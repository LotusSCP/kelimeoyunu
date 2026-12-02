import { startSequentialRound } from "./turn.ts";
import type { GameState } from "./state.ts";

export function startRound3(state: GameState) {
  startSequentialRound(state, "round3");
}
