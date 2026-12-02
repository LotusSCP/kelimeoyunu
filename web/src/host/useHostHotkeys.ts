import { useEffect } from "react";
import { PLAYER_IDS, type HostSnapshot, type PlayerId } from "shared";
import type { Socket } from "socket.io-client";
import { sendCommand } from "../socket";

type Args = {
  snapshot: HostSnapshot | null;
  writable: boolean;
  socket: Socket | null;
};

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function useHostHotkeys({ snapshot, writable, socket }: Args) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!writable || !socket || !snapshot) return;
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;

      const screen = snapshot.screen;
      const digit = event.code.match(/^Digit([1-4])$/);
      if (digit) {
        const id = PLAYER_IDS[Number(digit[1]) - 1] as PlayerId;
        event.preventDefault();
        if (screen === "round1" || screen === "round2" || screen === "round3") {
          sendCommand(socket, { type: "setFocus", playerId: id });
        } else if (screen === "suddendeath") {
          sendCommand(socket, { type: "buzz", playerId: id });
        }
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        if (snapshot.timerPaused && !snapshot.break) {
          sendCommand(socket, { type: "startFocusTimer" });
        }
        return;
      }

      const key = event.key.toLocaleLowerCase("tr");
      if (key === "d") {
        event.preventDefault();
        sendCommand(socket, { type: "correct" });
        return;
      }
      if (key === "y") {
        event.preventDefault();
        sendCommand(socket, { type: "wrong" });
        return;
      }
      if (key === "n") {
        event.preventDefault();
        sendCommand(socket, { type: "nextPlayer" });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [snapshot, writable, socket]);
}
