import { useEffect, useRef, useState } from "react";
import type { PublicSnapshot } from "shared";
import { playEvent, unlockAudio } from "../audio/playEvent";

export function useEventSound(snapshot: PublicSnapshot | null) {
  const lastId = useRef<string | null>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const arm = async () => {
      const ok = await unlockAudio();
      if (ok) setArmed(true);
    };
    window.addEventListener("pointerdown", arm);
    window.addEventListener("keydown", arm);
    return () => {
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
    };
  }, []);

  const lastBreak = useRef<string>("none");

  useEffect(() => {
    const event = snapshot?.event;
    if (event && event.id !== lastId.current) {
      lastId.current = event.id;
      if (armed) playEvent(event.type);
    }
    const phase = snapshot?.break?.phase ?? "none";
    if (phase !== lastBreak.current) {
      const prev = lastBreak.current;
      lastBreak.current = phase;
      if (!armed) return;
      if (phase === "open" && prev === "none") playEvent("break_open");
      if (phase === "locked" && prev === "open") playEvent("break_lock");
    }
  }, [snapshot?.event, snapshot?.break, armed]);

  return { armed, arm: async () => setArmed(Boolean(await unlockAudio())) };
}
