import { startSequentialRound } from "./turn.ts";
import type { GameState } from "./state.ts";

export function startRound2(state: GameState) {
  startSequentialRound(state, "round2");
}
