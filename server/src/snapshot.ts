import { PLAYER_IDS, type HostSnapshot, type PublicSnapshot } from "../../shared/index.ts";
import { packForPlayer } from "./round1.ts";
import type { GameState } from "./state.ts";

export function toPublicSnapshot(state: GameState): PublicSnapshot {
  return {
    screen: state.screen,
    question: state.question,
    chain: state.chain,
    timerRemaining: state.timerRemaining,
    timerPaused: state.timerPaused,
    focusPlayerId: state.lockAnswererId ?? state.focusPlayerId,
    firstFinisherId: state.firstFinisherId,
    break: state.break,
    hintText: state.hintText,
    event: state.event,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      score: p.score,
      lives: p.lives,
      jokers: { ...p.jokers },
      eliminated: p.eliminated,
      locked: p.locked,
      hadTurn: p.hadTurn,
      chain: [...p.chain],
      linkIndex: p.linkIndex,
      question: p.question,
      hintText: p.shownHint,
      timerRemaining: p.timerRemaining,
      finishedAtMs: p.finishedAtMs,
    })),
  };
}

export function toHostSnapshot(
  state: GameState,
  extras: {
    displayConnected: boolean;
    hostWritable: boolean;
    canUndo: boolean;
    buzzConnected: number;
  },
): HostSnapshot {
  const round1 = Object.fromEntries(
    PLAYER_IDS.map((id) => {
      const p = state.players.find((x) => x.id === id)!;
      return [
        id,
        {
          answer: p.answer,
          hint: p.hint,
          nextQuestion: packForPlayer(state, id)?.links[p.linkIndex + 1]?.question ?? null,
        },
      ];
    }),
  ) as HostSnapshot["host"]["round1"];

  return {
    ...toPublicSnapshot(state),
    host: {
      selectedPlayerId: state.selectedPlayerId,
      answer: state.answer,
      hint: state.hint,
      nextQuestion: state.nextQuestion,
      nextAnswer: state.nextAnswer,
      round1,
      packStatus: {
        round: state.screen,
        remainingChains: state.packs.length,
      },
      canUndo: extras.canUndo,
      displayConnected: extras.displayConnected,
      hostWritable: extras.hostWritable,
      blockedThisLink: [...state.failedThisLink],
      lockAnswererId: state.lockAnswererId,
      packs: structuredClone(state.packs),
      buzzConnected: extras.buzzConnected,
    },
  };
}
