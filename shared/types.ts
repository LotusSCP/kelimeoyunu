export type Screen =
  | "idle"
  | "intro"
  | "round1"
  | "round2"
  | "round3"
  | "suddendeath"
  | "final"
  | "results";

export type PlayerId = "p1" | "p2" | "p3" | "p4";

export const PLAYER_IDS: PlayerId[] = ["p1", "p2", "p3", "p4"];

export type EventType =
  | "correct"
  | "wrong"
  | "first_bonus"
  | "break_open"
  | "break_lock"
  | "break_ok"
  | "break_fail"
  | "break_close"
  | "timeout"
  | "eliminated"
  | "chain_complete"
  | "joker"
  | "player_named";

export type JokerKind = "skip" | "hint" | "steal_time";

export type ClientRole = "display" | "host" | "buzz";

export type PublicEvent = {
  id: string;
  type: EventType;
  playerId?: PlayerId;
  jokerKind?: JokerKind;
};

export type PublicPlayer = {
  id: PlayerId;
  name: string | null;
  score: number;
  lives: number;
  jokers: { skip: boolean; hint: boolean; steal_time: boolean };
  eliminated: boolean;
  locked: boolean;
  hadTurn: boolean;
  chain: string[];
  linkIndex: number;
  question: string | null;
  hintText: string | null;
  timerRemaining: number | null;
  finishedAtMs: number | null;
};

export type PublicSnapshot = {
  screen: Screen;
  question: string | null;
  chain: string[];
  timerRemaining: number | null;
  timerPaused: boolean;
  focusPlayerId: PlayerId | null;
  firstFinisherId: PlayerId | null;
  break: null | {
    phase: "open" | "locked";
    breakPlayerId: PlayerId | null;
  };
  hintText: string | null;
  event: PublicEvent | null;
  players: PublicPlayer[];
};

export type HostSnapshot = PublicSnapshot & {
  host: {
    selectedPlayerId: PlayerId | null;
    answer: string | null;
    hint: string | null;
    nextQuestion: string | null;
    nextAnswer: string | null;
    round1: Record<
      PlayerId,
      {
        answer: string | null;
        hint: string | null;
        nextQuestion: string | null;
      }
    >;
    packStatus: { round: Screen; remainingChains: number };
    canUndo: boolean;
    displayConnected: boolean;
    hostWritable: boolean;
    blockedThisLink: PlayerId[];
    lockAnswererId: PlayerId | null;
    packs: ChainPack[];
    buzzConnected: number;
  };
};

export type Link = {
  question: string;
  answer: string;
  hint?: string;
};

export type ChainPack = {
  id: string;
  round: Screen;
  links: Link[];
};

export type Command =
  | { type: "setName"; playerId: PlayerId; name: string }
  | { type: "loadPacks"; packs: ChainPack[] }
  | { type: "reloadPacks" }
  | { type: "buzz"; playerId: PlayerId }
  | { type: "showIntro" }
  | { type: "gotoScreen"; screen: Screen }
  | { type: "selectPlayer"; playerId: PlayerId | null }
  | { type: "setFocus"; playerId: PlayerId }
  | { type: "startAllTimers" }
  | { type: "pauseAllTimers" }
  | { type: "startFocusTimer" }
  | { type: "pauseTimer" }
  | { type: "correct" }
  | { type: "wrong" }
  | { type: "breakOpen" }
  | { type: "breakLock"; playerId: PlayerId }
  | { type: "breakOk" }
  | { type: "breakFail" }
  | { type: "breakClose" }
  | { type: "lockAnswerer"; playerId: PlayerId }
  | { type: "skipQuestion" }
  | { type: "nextPlayer" }
  | { type: "joker"; kind: JokerKind; targetId?: PlayerId }
  | { type: "gotoFinal"; playerId: PlayerId }
  | { type: "adjustScore"; playerId: PlayerId; delta: number }
  | { type: "undo" }
  | { type: "resetShow" };
