import {
  PLAYER_IDS,
  type ChainPack,
  type PlayerId,
  type PublicEvent,
  type PublicPlayer,
  type Screen,
} from "../../shared/index.ts";

export type PlayerState = Omit<PublicPlayer, "hintText"> & {
  answer: string | null;
  hint: string | null;
  shownHint: string | null;
};

export type GameState = {
  screen: Screen;
  question: string | null;
  answer: string | null;
  hint: string | null;
  nextQuestion: string | null;
  nextAnswer: string | null;
  chain: string[];
  timerRemaining: number | null;
  timerPaused: boolean;
  focusPlayerId: PlayerId | null;
  selectedPlayerId: PlayerId | null;
  firstFinisherId: PlayerId | null;
  break: null | {
    phase: "open" | "locked";
    breakPlayerId: PlayerId | null;
  };
  hintText: string | null;
  event: PublicEvent | null;
  eventQueue: PublicEvent[];
  players: PlayerState[];
  packs: ChainPack[];
  packIndex: number;
  linkIndex: number;
  lockAnswererId: PlayerId | null;
  failedThisLink: PlayerId[];
  chainOwnerId: PlayerId | null;
  stolen: boolean;
  suddenDeathIds: PlayerId[];
};

export function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

export function createInitialState(): GameState {
  return {
    screen: "idle",
    question: null,
    answer: null,
    hint: null,
    nextQuestion: null,
    nextAnswer: null,
    chain: [],
    timerRemaining: null,
    timerPaused: true,
    focusPlayerId: null,
    selectedPlayerId: "p1",
    firstFinisherId: null,
    break: null,
    hintText: null,
    event: null,
    eventQueue: [],
    lockAnswererId: null,
    failedThisLink: [],
    chainOwnerId: null,
    stolen: false,
    suddenDeathIds: [],
    packs: [],
    packIndex: 0,
    linkIndex: 0,
    players: PLAYER_IDS.map((id) => ({
      id,
      name: null,
      score: 0,
      lives: 3,
      jokers: { skip: true, hint: true, steal_time: true },
      eliminated: false,
      locked: false,
      hadTurn: false,
      chain: [],
      linkIndex: 0,
      question: null,
      answer: null,
      hint: null,
      shownHint: null,
      timerRemaining: null,
      finishedAtMs: null,
    })),
  };
}
