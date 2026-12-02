import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PLAYER_IDS, type PlayerId, type PublicSnapshot } from "shared";
import type { Socket } from "socket.io-client";
import { connect, sendCommand } from "../socket";
import "./BuzzPage.css";

export function BuzzPage() {
  const [params] = useSearchParams();
  const seat = params.get("seat") as PlayerId | null;
  const socketRef = useRef<Socket | null>(null);
  const [snapshot, setSnapshot] = useState<PublicSnapshot | null>(null);
  const [flash, setFlash] = useState<PlayerId | null>(null);

  useEffect(() => {
    const socket = connect("buzz");
    socketRef.current = socket;
    socket.on("state:public", setSnapshot);
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const waiting =
    snapshot?.screen === "suddendeath" ||
    (snapshot?.screen === "round2" && snapshot.break?.phase === "open");

  const locked =
    snapshot?.screen === "round3"
      ? snapshot.focusPlayerId
      : snapshot?.break?.phase === "locked"
        ? snapshot.break.breakPlayerId
        : null;

  const seats = useMemo(
    () => (seat && PLAYER_IDS.includes(seat) ? [seat] : PLAYER_IDS),
    [seat],
  );

  const buzz = (id: PlayerId) => {
    const socket = socketRef.current;
    if (!socket || !waiting) return;
    setFlash(id);
    window.setTimeout(() => setFlash((cur) => (cur === id ? null : cur)), 250);
    sendCommand(socket, { type: "buzz", playerId: id });
  };

  return (
    <div className={`buzz${waiting ? " live" : ""}`}>
      <header>
        <h1>BUZZER</h1>
        <p>
          {!snapshot
            ? "Bağlanıyor…"
            : waiting
              ? "Basın"
              : snapshot.screen === "round2"
                ? "Zincir geçsin diye açılınca basılır"
                : "2. tur çalma ve ani ölümde çalışır"}
        </p>
      </header>
      <div className={`pads pads-${seats.length}`}>
        {seats.map((id) => {
          const player = snapshot?.players.find((p) => p.id === id);
          const dead = Boolean(player?.eliminated || player?.locked);
          const mine = locked === id;
          const blocked = Boolean(locked && locked !== id);
          return (
            <button
              key={id}
              type="button"
              className={`pad${mine ? " mine" : ""}${flash === id ? " flash" : ""}`}
              disabled={!waiting || dead || blocked || Boolean(locked)}
              onPointerDown={(e) => {
                e.preventDefault();
                if (!waiting || dead || blocked) return;
                buzz(id);
              }}
            >
              <span className="pad-id">{id.replace("p", "")}</span>
              <span className="pad-name">{player?.name ?? id.toUpperCase()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
