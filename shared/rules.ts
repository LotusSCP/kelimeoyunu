export const TIMER_MS = {
  round1: 180_000,
  round2: 180_000,
  round3: 180_000,
} as const;

export const POINTS = {
  link: 10,
} as const;

export const LIVES_START = 3;
export const CHAIN_LENGTH = 10;
export const SUDDEN_DEATH_LINKS = 3;
export const TICK_HZ = 10;
export const EVENT_QUEUE_MAX = 3;

export const EVENT_MS: Record<string, number> = {
  correct: 600,
  wrong: 700,
  first_bonus: 1200,
  break_ok: 1000,
  break_fail: 1000,
  timeout: 800,
  eliminated: 1800,
  chain_complete: 2500,
  joker: 2000,
  player_named: 600,
};

export const SLOGAN = "Zinciri başlat… son halkaya ulaş!";
export const TITLE = "KELİME ZİNCİRİ";
