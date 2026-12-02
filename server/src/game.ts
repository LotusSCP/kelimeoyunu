import { EVENT_MS, TICK_HZ, type Command } from "../../shared/index.ts";
import { loadPacksFromDisk } from "./loadPacks.ts";
import { reduce } from "./reduce.ts";
import { endCurrentAttempt } from "./turn.ts";
import { toHostSnapshot, toPublicSnapshot } from "./snapshot.ts";
import { createInitialState, type GameState } from "./state.ts";

type Listener = () => void;

export class Game {
  private defaultPacks = loadPacksFromDisk();
  private state: GameState = this.freshState();
  private undoStack: GameState[] = [];
  private listeners = new Set<Listener>();
  private eventTimer: ReturnType<typeof setTimeout> | null = null;
  private lastTick = Date.now();
  displayCount = 0;
  buzzCount = 0;

  constructor() {
    setInterval(() => this.tick(), 1000 / TICK_HZ);
  }

  private freshState(): GameState {
    const state = createInitialState();
    state.packs = structuredClone(this.defaultPacks);
    return state;
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  publicSnapshot() {
    return toPublicSnapshot(this.state);
  }

  hostSnapshot(hostWritable: boolean) {
    return toHostSnapshot(this.state, {
      displayConnected: this.displayCount > 0,
      hostWritable,
      canUndo: this.undoStack.length > 0,
      buzzConnected: this.buzzCount,
    });
  }

  apply(command: Command) {
    if (command.type === "undo") {
      const prev = this.undoStack.pop();
      if (prev) {
        this.clearEventTimer();
        this.state = prev;
        this.emit();
      }
      return;
    }

    if (command.type === "reloadPacks") {
      this.undoStack.push(structuredClone(this.state));
      if (this.undoStack.length > 20) this.undoStack.shift();
      this.defaultPacks = loadPacksFromDisk();
      this.state = structuredClone(this.state);
      this.state.packs = structuredClone(this.defaultPacks);
      this.emit();
      return;
    }

    this.undoStack.push(structuredClone(this.state));
    if (this.undoStack.length > 20) this.undoStack.shift();

    const { state, eventHoldMs } = reduce(this.state, command);
    this.state = state;
    if (command.type === "loadPacks") {
      this.defaultPacks = structuredClone(this.state.packs);
    }
    if (command.type === "resetShow") {
      this.state.packs = structuredClone(this.defaultPacks);
    }
    this.clearEventTimer();
    if (eventHoldMs != null && this.state.event) {
      this.scheduleEventClear(eventHoldMs);
    }
    this.emit();
  }

  private tick() {
    const now = Date.now();
    const dt = now - this.lastTick;
    this.lastTick = now;
    if (this.state.timerPaused) return;

    let changed = false;
    const timed =
      this.state.screen === "round1" ||
      this.state.screen === "round2" ||
      this.state.screen === "round3";
    if (timed && this.state.timerRemaining != null) {
      const next = Math.max(0, this.state.timerRemaining - dt);
      if (next !== this.state.timerRemaining) {
        this.state.timerRemaining = next;
        const focus = this.state.players.find((p) => p.id === this.state.focusPlayerId);
        if (focus) focus.timerRemaining = next;
        changed = true;
      }
      if (next === 0) {
        const focus = this.state.players.find((p) => p.id === this.state.focusPlayerId);
        endCurrentAttempt(this.state, !this.state.stolen);
        this.state.eventQueue.push({
          id: `t${now}-to`,
          type: "timeout",
          playerId: focus?.id,
        });
        if (!this.state.event) {
          this.state.event = this.state.eventQueue.shift() ?? null;
          if (this.state.event) this.scheduleEventClear(EVENT_MS.timeout);
        }
        changed = true;
      }
    }
    if (changed) this.emit();
  }

  private scheduleEventClear(ms: number) {
    this.clearEventTimer();
    this.eventTimer = setTimeout(() => {
      // Keep joker hints on screen until the next link is presented.
      const queued = this.state.eventQueue.shift() ?? null;
      this.state.event = queued;
      if (queued) {
        this.scheduleEventClear(EVENT_MS[queued.type] ?? 600);
      }
      this.emit();
    }, ms);
  }

  private clearEventTimer() {
    if (this.eventTimer) {
      clearTimeout(this.eventTimer);
      this.eventTimer = null;
    }
  }
}
