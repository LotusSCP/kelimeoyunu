import type { EventType } from "shared";

let ctx: AudioContext | null = null;

export function audioContext(): AudioContext | null {
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  return ctx;
}

export async function unlockAudio() {
  const audio = audioContext();
  if (!audio) return false;
  if (audio.state === "suspended") await audio.resume();
  return audio.state === "running";
}

function tone(
  audio: AudioContext,
  freq: number,
  when: number,
  duration: number,
  type: OscillatorType,
  gain: number,
) {
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, when);
  amp.gain.exponentialRampToValueAtTime(gain, when + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(amp);
  amp.connect(audio.destination);
  osc.start(when);
  osc.stop(when + duration + 0.02);
}

export function playEvent(type: EventType) {
  const audio = audioContext();
  if (!audio || audio.state !== "running") return;
  const t = audio.currentTime;

  switch (type) {
    case "correct":
    case "break_ok":
      tone(audio, 523, t, 0.12, "triangle", 0.18);
      tone(audio, 784, t + 0.1, 0.18, "triangle", 0.2);
      break;
    case "wrong":
    case "break_fail":
      tone(audio, 180, t, 0.28, "sawtooth", 0.14);
      tone(audio, 140, t + 0.12, 0.22, "sawtooth", 0.12);
      break;
    case "first_bonus":
      tone(audio, 659, t, 0.12, "square", 0.12);
      tone(audio, 880, t + 0.12, 0.14, "square", 0.12);
      tone(audio, 1175, t + 0.26, 0.22, "triangle", 0.16);
      break;
    case "chain_complete":
      tone(audio, 392, t, 0.16, "triangle", 0.16);
      tone(audio, 523, t + 0.14, 0.16, "triangle", 0.16);
      tone(audio, 659, t + 0.28, 0.18, "triangle", 0.16);
      tone(audio, 784, t + 0.46, 0.35, "triangle", 0.2);
      break;
    case "timeout":
      tone(audio, 220, t, 0.4, "sine", 0.16);
      break;
    case "eliminated":
      tone(audio, 330, t, 0.18, "sawtooth", 0.12);
      tone(audio, 220, t + 0.16, 0.22, "sawtooth", 0.12);
      tone(audio, 110, t + 0.34, 0.4, "triangle", 0.14);
      break;
    case "joker":
      tone(audio, 880, t, 0.08, "square", 0.08);
      tone(audio, 1320, t + 0.08, 0.12, "square", 0.08);
      break;
    case "player_named":
      tone(audio, 698, t, 0.12, "sine", 0.1);
      break;
    case "break_open":
      tone(audio, 196, t, 0.18, "square", 0.1);
      tone(audio, 247, t + 0.16, 0.22, "square", 0.12);
      break;
    case "break_lock":
    case "break_close":
      tone(audio, 440, t, 0.1, "triangle", 0.1);
      break;
    default:
      break;
  }
}
