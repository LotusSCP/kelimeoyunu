import { CHAIN_LENGTH, EVENT_MS, POINTS, SUDDEN_DEATH_LINKS, type Command, type PublicEvent } from "../../shared/index.ts";
import { startRound1 } from "./round1.ts";
import { startRound2 } from "./round2.ts";
import { startRound3 } from "./round3.ts";
import { sanitizePacks } from "./loadPacks.ts";
import { cloneState, createInitialState, type GameState } from "./state.ts";
import {
  endCurrentAttempt,
  nextWithoutTurn,
  presentFocusLink,
  resolveRoundEnd,
  resolveSuddenDeath,
  startFocusSlot,
  startSuddenDeath,
  transferChain,
} from "./turn.ts";

let eventSeq = 0;

function makeEvent(type: PublicEvent["type"], playerId?: PublicEvent["playerId"]): PublicEvent {
  eventSeq += 1;
  return { id: `e${eventSeq}`, type, playerId };
}

export type ReduceResult = {
  state: GameState;
  eventHoldMs: number | null;
};

function chainLimit(state: GameState) {
  return state.screen === "suddendeath" ? SUDDEN_DEATH_LINKS : CHAIN_LENGTH;
}

function afterLink(state: GameState) {
  const limit = chainLimit(state);
  if (state.chain.length >= limit) {
    if (state.screen === "suddendeath") {
      state.timerPaused = true;
      state.break = null;
      return resolveSuddenDeath(state);
    }
    endCurrentAttempt(state, !state.stolen);
    return "done";
  }
  state.linkIndex += 1;
  if (state.screen === "suddendeath") {
    state.break = { phase: "open", breakPlayerId: null };
    state.lockAnswererId = null;
    state.focusPlayerId = null;
  }
  presentFocusLink(state);
  return null;
}

export function reduce(state: GameState, command: Command): ReduceResult {
  const next = cloneState(state);
  let eventHoldMs: number | null = null;

  const pushEvent = (event: PublicEvent) => {
    next.event = event;
    eventHoldMs = EVENT_MS[event.type] ?? 600;
  };

  const queueEvent = (event: PublicEvent) => {
    next.eventQueue.push(event);
  };

  switch (command.type) {
    case "setName": {
      const player = next.players.find((p) => p.id === command.playerId);
      if (!player) break;
      const name = command.name.trim().slice(0, 24);
      player.name = name.length ? name : null;
      if (next.screen === "intro" || next.screen === "idle") {
        pushEvent(makeEvent("player_named", command.playerId));
      }
      break;
    }
    case "showIntro": {
      next.screen = "intro";
      next.question = null;
      next.answer = null;
      next.chain = [];
      next.timerRemaining = null;
      break;
    }
    case "gotoScreen": {
      if (command.screen === "round1") startRound1(next);
      else if (command.screen === "round2") startRound2(next);
      else if (command.screen === "round3" || command.screen === "final") startRound3(next);
      else if (command.screen === "suddendeath") {
        const tied = next.players.filter((p) => !p.eliminated);
        startSuddenDeath(next, tied.map((p) => p.id));
      } else if (command.screen === "results") {
        next.screen = "results";
        next.timerPaused = true;
        next.question = null;
        next.answer = null;
        next.break = null;
        next.hintText = null;
      } else next.screen = command.screen;
      break;
    }
    case "gotoFinal": {
      startRound3(next);
      if (!next.players.find((p) => p.id === command.playerId)?.eliminated) {
        startFocusSlot(next, command.playerId);
      }
      break;
    }
    case "startAllTimers":
    case "startFocusTimer": {
      if (next.break) break;
      const focus = next.players.find((p) => p.id === next.focusPlayerId);
      if (focus?.hadTurn) break;
      next.timerPaused = false;
      break;
    }
    case "pauseAllTimers":
    case "pauseTimer": {
      next.timerPaused = true;
      break;
    }
    case "nextPlayer": {
      if (next.screen === "suddendeath") break;
      const id = nextWithoutTurn(next);
      if (id) {
        startFocusSlot(next, id);
        break;
      }
      const previouslyOut = new Set(state.players.filter((p) => p.eliminated).map((p) => p.id));
      const result = resolveRoundEnd(next);
      if (result === "eliminated" || result === "champion") {
        const just = next.players.find((p) => p.eliminated && !previouslyOut.has(p.id));
        if (just) pushEvent(makeEvent("eliminated", just.id));
      }
      break;
    }
    case "selectPlayer": {
      next.selectedPlayerId = command.playerId;
      if (command.playerId) {
        const player = next.players.find((p) => p.id === command.playerId);
        if (player && !player.eliminated && !player.hadTurn) startFocusSlot(next, command.playerId);
      }
      break;
    }
    case "setFocus": {
      const player = next.players.find((p) => p.id === command.playerId);
      if (player && !player.eliminated && !player.hadTurn) startFocusSlot(next, command.playerId);
      break;
    }
    case "lockAnswerer":
    case "buzz": {
      const id = command.playerId;
      const player = next.players.find((p) => p.id === id);
      if (!player || player.eliminated) break;
      if (next.screen === "suddendeath") {
        if (!next.suddenDeathIds.includes(id)) break;
        if (next.lockAnswererId) break;
        if (next.failedThisLink.includes(id)) break;
        next.lockAnswererId = id;
        next.focusPlayerId = id;
        next.break = { phase: "locked", breakPlayerId: id };
        break;
      }
      if (next.screen !== "round2" || next.break?.phase !== "open") break;
      if (id === next.focusPlayerId) break;
      if (next.failedThisLink.includes(id)) break;
      next.break = { phase: "locked", breakPlayerId: id };
      break;
    }
    case "correct": {
      if (next.screen === "suddendeath") {
        const id = next.lockAnswererId ?? next.break?.breakPlayerId;
        const player = id ? next.players.find((p) => p.id === id) : undefined;
        if (!id || !player || !next.answer) break;
        next.chain.push(next.answer);
        player.score += POINTS.link;
        player.chain = [...next.chain];
        next.lockAnswererId = null;
        pushEvent(makeEvent("correct", id));
        const fin = afterLink(next);
        if (fin && fin !== "done") queueEvent(makeEvent("eliminated", fin));
        break;
      }
      if (next.break?.phase === "locked" && next.screen === "round2") {
        const breakerId = next.break.breakPlayerId;
        const breaker = breakerId ? next.players.find((p) => p.id === breakerId) : undefined;
        if (!breaker || !breakerId || !next.answer) break;
        breaker.score += POINTS.link;
        next.chain.push(next.answer);
        breaker.chain = [...next.chain];
        transferChain(next, breakerId);
        pushEvent(makeEvent("break_ok", breakerId));
        if (next.chain.length >= CHAIN_LENGTH) {
          endCurrentAttempt(next, false);
          queueEvent(makeEvent("chain_complete", breakerId));
        } else {
          next.linkIndex += 1;
          presentFocusLink(next);
        }
        break;
      }
      if (next.break) break;
      const id = next.focusPlayerId;
      const player = id ? next.players.find((p) => p.id === id) : undefined;
      if (!id || !player || player.eliminated || !next.answer) break;
      if (player.hadTurn && !next.stolen) break;
      next.chain.push(next.answer);
      player.score += POINTS.link;
      player.chain = [...next.chain];
      pushEvent(makeEvent("correct", id));
      if (next.chain.length >= chainLimit(next)) {
        endCurrentAttempt(next, !next.stolen);
        queueEvent(makeEvent("chain_complete", id));
      } else {
        next.linkIndex += 1;
        presentFocusLink(next);
      }
      break;
    }
    case "wrong": {
      if (next.screen === "suddendeath") {
        const id = next.lockAnswererId ?? next.break?.breakPlayerId;
        if (!id) break;
        next.failedThisLink.push(id);
        next.lockAnswererId = null;
        next.focusPlayerId = null;
        next.break = { phase: "open", breakPlayerId: null };
        pushEvent(makeEvent("wrong", id));
        if (next.answer) {
          next.chain.push(next.answer);
          const fin = afterLink(next);
          if (fin && fin !== "done") queueEvent(makeEvent("eliminated", fin));
        }
        break;
      }
      if (next.break?.phase === "locked") {
        const breakerId = next.break.breakPlayerId;
        if (!breakerId) break;
        next.failedThisLink.push(breakerId);
        next.break = { phase: "open", breakPlayerId: null };
        pushEvent(makeEvent("break_fail", breakerId));
        break;
      }
      if (next.break) break;
      const id = next.focusPlayerId;
      const player = id ? next.players.find((p) => p.id === id) : undefined;
      if (!id || !player || !next.answer) break;
      next.chain.push(next.answer);
      player.chain = [...next.chain];
      pushEvent(makeEvent("wrong", id));
      if (next.chain.length >= chainLimit(next)) {
        endCurrentAttempt(next, !next.stolen);
      } else {
        next.linkIndex += 1;
        presentFocusLink(next);
      }
      break;
    }
    case "breakOpen": {
      if (next.screen !== "round2" || next.break) break;
      next.break = { phase: "open", breakPlayerId: null };
      next.timerPaused = true;
      next.failedThisLink = [];
      break;
    }
    case "breakLock": {
      if (next.screen !== "round2" || next.break?.phase !== "open") break;
      if (command.playerId === next.focusPlayerId) break;
      if (next.failedThisLink.includes(command.playerId)) break;
      const breaker = next.players.find((p) => p.id === command.playerId);
      if (!breaker || breaker.eliminated) break;
      next.break = { phase: "locked", breakPlayerId: command.playerId };
      break;
    }
    case "breakOk": {
      const breakerId = next.break?.breakPlayerId;
      if (next.screen !== "round2" || next.break?.phase !== "locked" || !breakerId || !next.answer) break;
      const breaker = next.players.find((p) => p.id === breakerId);
      if (!breaker) break;
      breaker.score += POINTS.link;
      next.chain.push(next.answer);
      transferChain(next, breakerId);
      pushEvent(makeEvent("break_ok", breakerId));
      if (next.chain.length >= CHAIN_LENGTH) {
        endCurrentAttempt(next, false);
        queueEvent(makeEvent("chain_complete", breakerId));
      } else {
        next.linkIndex += 1;
        presentFocusLink(next);
      }
      break;
    }
    case "breakFail": {
      const breakerId = next.break?.breakPlayerId;
      if (next.screen !== "round2" || next.break?.phase !== "locked" || !breakerId) break;
      next.failedThisLink.push(breakerId);
      next.break = { phase: "open", breakPlayerId: null };
      pushEvent(makeEvent("break_fail", breakerId));
      break;
    }
    case "breakClose": {
      if (!next.break) break;
      next.break = null;
      next.timerPaused = false;
      break;
    }
    case "resetShow": {
      return { state: createInitialState(), eventHoldMs: null };
    }
    case "loadPacks": {
      next.packs = sanitizePacks(command.packs);
      break;
    }
    case "reloadPacks":
    case "joker":
    case "skipQuestion":
      break;
    case "adjustScore": {
      const player = next.players.find((p) => p.id === command.playerId);
      if (player) player.score = Math.max(0, player.score + command.delta);
      break;
    }
    default:
      break;
  }

  return { state: next, eventHoldMs };
}
