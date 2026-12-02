import { startSequentialRound } from "./turn.ts";
import type { GameState } from "./state.ts";
import type { PlayerId } from "../../shared/index.ts";
import { startFocusSlot } from "./turn.ts";

export function startFinal(state: GameState, playerId?: PlayerId) {
  startSequentialRound(state, "round3");
  if (playerId && !state.players.find((p) => p.id === playerId)?.eliminated) {
    startFocusSlot(state, playerId);
  }
}
