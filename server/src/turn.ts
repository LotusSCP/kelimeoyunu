import {
  CHAIN_LENGTH,
  PLAYER_IDS,
  SUDDEN_DEATH_LINKS,
  TIMER_MS,
  type PlayerId,
  type Screen,
} from "../../shared/index.ts";
import type { GameState, PlayerState } from "./state.ts";

export function timerFor(screen: Screen) {
  if (screen === "round2") return TIMER_MS.round2;
  if (screen === "round3" || screen === "suddendeath") return TIMER_MS.round3;
  return TIMER_MS.round1;
}

export function aliveIds(state: GameState): PlayerId[] {
  return PLAYER_IDS.filter((id) => {
    const player = state.players.find((p) => p.id === id);
    return Boolean(player && !player.eliminated);
  });
}

export function packForActiveChain(state: GameState) {
  if (state.screen === "suddendeath") {
    return state.packs.find((pack) => pack.round === "suddendeath");
  }
  if (state.screen === "round3") {
    return (
      state.packs.find((pack) => pack.round === "round3") ??
      state.packs.find((pack) => pack.round === "final")
    );
  }
  const owner = state.chainOwnerId ?? state.focusPlayerId ?? "p1";
  if (state.screen === "round2") {
    const packs = state.packs.filter((pack) => pack.round === "round2").sort((a, b) => a.id.localeCompare(b.id));
    const idx = Math.max(0, aliveIds(state).indexOf(owner));
    return packs[idx] ?? packs[0];
  }
  const packs = state.packs.filter((pack) => pack.round === "round1").sort((a, b) => a.id.localeCompare(b.id));
  return packs[PLAYER_IDS.indexOf(owner)] ?? packs[0];
}

export function presentFocusLink(state: GameState) {
  const pack = packForActiveChain(state);
  const link = pack?.links[state.linkIndex];
  state.failedThisLink = [];
  state.lockAnswererId = null;
  state.hintText = null;
  if (!link) {
    state.question = pack ? "Zincir bitti" : "Paket yok";
    state.answer = null;
    state.hint = null;
    state.nextQuestion = null;
    state.nextAnswer = null;
    return;
  }
  const nextLink = pack.links[state.linkIndex + 1];
  state.question = link.question;
  state.answer = link.answer;
  state.hint = link.hint ?? null;
  state.nextQuestion = nextLink?.question ?? null;
  state.nextAnswer = nextLink?.answer ?? null;
}

export function startFocusSlot(state: GameState, playerId: PlayerId) {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.eliminated) return;
  state.focusPlayerId = playerId;
  state.chainOwnerId = playerId;
  state.stolen = false;
  state.chain = [];
  state.linkIndex = 0;
  state.break = null;
  const ms = timerFor(state.screen);
  state.timerPaused = true;
  state.timerRemaining = ms;
  player.timerRemaining = ms;
  player.locked = false;
  player.chain = [];
  player.linkIndex = 0;
  presentFocusLink(state);
}

export function endCurrentAttempt(state: GameState, markOwnerDone: boolean) {
  const focus = state.players.find((p) => p.id === state.focusPlayerId);
  const owner = state.players.find((p) => p.id === state.chainOwnerId);
  const ms = timerFor(state.screen);
  const used = ms - (state.timerRemaining ?? 0);
  if (markOwnerDone && owner && !state.stolen) {
    owner.hadTurn = true;
    owner.finishedAtMs = used;
    owner.locked = true;
  }
  if (state.stolen && owner) {
    owner.hadTurn = true;
    owner.locked = true;
    if (owner.finishedAtMs == null) owner.finishedAtMs = used;
  }
  if (focus) focus.chain = [...state.chain];
  state.timerPaused = true;
  state.break = null;
  state.stolen = false;
}

export function nextWithoutTurn(state: GameState): PlayerId | null {
  const ids = aliveIds(state);
  const start = ids.indexOf(state.focusPlayerId ?? ids[0] ?? "p1");
  const ordered = ids.map((_, i) => ids[(Math.max(0, start) + i) % ids.length]);
  return ordered.find((id) => {
    const player = state.players.find((p) => p.id === id);
    return player && !player.hadTurn;
  }) ?? null;
}

export function startSequentialRound(state: GameState, screen: "round1" | "round2" | "round3") {
  state.screen = screen;
  state.stolen = false;
  state.break = null;
  state.lockAnswererId = null;
  state.suddenDeathIds = [];
  state.hintText = null;
  if (screen === "round1") {
    for (const player of state.players) {
      player.eliminated = false;
      player.score = 0;
    }
  }
  const ms = timerFor(screen);
  for (const player of state.players) {
    player.hadTurn = player.eliminated;
    player.locked = player.eliminated;
    player.chain = [];
    player.linkIndex = 0;
    player.timerRemaining = player.eliminated ? 0 : ms;
    player.finishedAtMs = null;
    player.shownHint = null;
  }
  const first = aliveIds(state)[0];
  if (first) startFocusSlot(state, first);
}

export function transferChain(state: GameState, breakerId: PlayerId) {
  const owner = state.players.find((p) => p.id === state.chainOwnerId);
  const breaker = state.players.find((p) => p.id === breakerId);
  if (!breaker || breaker.eliminated) return;
  if (owner) {
    owner.hadTurn = true;
    owner.locked = true;
    owner.chain = [...state.chain];
    owner.finishedAtMs = timerFor(state.screen) - (state.timerRemaining ?? 0);
  }
  state.stolen = true;
  state.focusPlayerId = breakerId;
  state.break = null;
  breaker.locked = false;
  state.timerPaused = false;
}

export function startSuddenDeath(state: GameState, ids: PlayerId[]) {
  state.screen = "suddendeath";
  state.suddenDeathIds = ids;
  state.focusPlayerId = null;
  state.chainOwnerId = null;
  state.chain = [];
  state.linkIndex = 0;
  state.break = { phase: "open", breakPlayerId: null };
  state.timerPaused = true;
  state.timerRemaining = null;
  state.stolen = false;
  presentFocusLink(state);
}

function timeUsed(player: PlayerState) {
  return player.finishedAtMs ?? timerFor("round1");
}

export function pickLastPlace(players: PlayerState[]): PlayerState[] {
  if (players.length <= 1) return players;
  const min = Math.min(...players.map((p) => p.score));
  return players.filter((p) => p.score === min);
}

export function pickFinalLoser(players: PlayerState[]): PlayerState | null {
  if (players.length < 2) return null;
  const sorted = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aDone = a.chain.length >= CHAIN_LENGTH || (a.finishedAtMs != null && a.hadTurn);
    const bDone = b.chain.length >= CHAIN_LENGTH || (b.finishedAtMs != null && b.hadTurn);
    if (a.score === b.score) {
      return timeUsed(a) - timeUsed(b);
    }
    return Number(bDone) - Number(aDone);
  });
  return sorted[sorted.length - 1] ?? null;
}

export function resolveRoundEnd(state: GameState): "eliminated" | "suddendeath" | "champion" | "wait" {
  if (nextWithoutTurn(state)) return "wait";
  const live = state.players.filter((p) => !p.eliminated);
  if (state.screen === "round3") {
    if (live.length < 2) return "champion";
    const sameScore = live.every((p) => p.score === live[0]?.score);
    const sameTime = live.every((p) => timeUsed(p) === timeUsed(live[0]!));
    if (sameScore && sameTime) {
      startSuddenDeath(state, live.map((p) => p.id));
      return "suddendeath";
    }
    const loser = pickFinalLoser(live);
    if (loser) loser.eliminated = true;
    return "champion";
  }
  const last = pickLastPlace(live);
  if (last.length === 1 && last[0]) {
    last[0].eliminated = true;
    return "eliminated";
  }
  if (last.length === live.length) {
    const slowest = [...last].sort((a, b) => timeUsed(b) - timeUsed(a))[0];
    if (slowest) slowest.eliminated = true;
    return "eliminated";
  }
  startSuddenDeath(state, last.map((p) => p.id));
  return "suddendeath";
}

export function resolveSuddenDeath(state: GameState): PlayerId | null {
  const group = state.players.filter((p) => state.suddenDeathIds.includes(p.id) && !p.eliminated);
  if (group.length <= 1) return group[0]?.id ?? null;
  const last = pickLastPlace(group);
  if (last.length === 1 && last[0]) {
    last[0].eliminated = true;
    return last[0].id;
  }
  const slowest = [...last].sort((a, b) => timeUsed(b) - timeUsed(a))[0];
  if (slowest) {
    slowest.eliminated = true;
    return slowest.id;
  }
  return null;
}

export function advanceAfterJudge(state: GameState, completed: boolean) {
  const focus = state.players.find((p) => p.id === state.focusPlayerId);
  if (focus) {
    focus.chain = [...state.chain];
    focus.linkIndex = state.linkIndex;
  }
  const limit = state.screen === "suddendeath" ? SUDDEN_DEATH_LINKS : CHAIN_LENGTH;
  if (completed || state.chain.length >= limit || state.linkIndex + 1 >= limit) {
    if (state.screen === "suddendeath") {
      state.linkIndex += 1;
      if (state.linkIndex >= SUDDEN_DEATH_LINKS) {
        state.timerPaused = true;
      } else {
        state.break = { phase: "open", breakPlayerId: null };
        presentFocusLink(state);
      }
      return;
    }
    endCurrentAttempt(state, !state.stolen);
    return;
  }
  state.linkIndex += 1;
  presentFocusLink(state);
}
