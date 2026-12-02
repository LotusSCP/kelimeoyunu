import { PLAYER_IDS, type PlayerId } from "../../shared/index.ts";
import { startSequentialRound } from "./turn.ts";
import type { GameState } from "./state.ts";

export function round1Packs(state: GameState) {
  return state.packs
    .filter((pack) => pack.round === "round1")
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function packForPlayer(state: GameState, playerId: PlayerId) {
  return round1Packs(state)[PLAYER_IDS.indexOf(playerId)];
}

export function startRound1(state: GameState) {
  startSequentialRound(state, "round1");
}
