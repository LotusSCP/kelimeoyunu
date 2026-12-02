import { useEffect, useRef, useState } from "react";
import { PLAYER_IDS, type HostSnapshot, type PlayerId } from "shared";
import type { Socket } from "socket.io-client";
import { DisplayView } from "../display/DisplayView";
import { connect, sendCommand } from "../socket";
import { HostResults } from "./HostResults";
import { HostSuddenDeath } from "./HostSuddenDeath";
import { HostRound1 } from "./HostRound1";
import { HostRound2 } from "./HostRound2";
import { HostPacks } from "./HostPacks";
import { HostRound3 } from "./HostRound3";
import { useHostHotkeys } from "./useHostHotkeys";
import "./HostPage.css";

const LABELS: Record<PlayerId, string> = {
  p1: "A",
  p2: "B",
  p3: "C",
  p4: "D",
};

export function HostPage() {
  const socketRef = useRef<Socket | null>(null);
  const [snapshot, setSnapshot] = useState<HostSnapshot | null>(null);
  const [draft, setDraft] = useState<Record<PlayerId, string>>({
    p1: "",
    p2: "",
    p3: "",
    p4: "",
  });

  useEffect(() => {
    const socket = connect("host");
    socketRef.current = socket;
    socket.on("state:host", (next: HostSnapshot) => {
      setSnapshot(next);
      setDraft((prev) => {
        const merged = { ...prev };
        for (const id of PLAYER_IDS) {
          const name = next.players.find((p) => p.id === id)?.name ?? "";
          if (prev[id] === "" && name) merged[id] = name;
        }
        return merged;
      });
    });
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const previewScale = 0.34;
  const writable = Boolean(snapshot?.host.hostWritable);
  const socket = socketRef.current;
  useHostHotkeys({ snapshot, writable, socket });

  const commitName = (id: PlayerId, value: string) => {
    if (!socket) return;
    sendCommand(socket, { type: "setName", playerId: id, name: value });
  };

  return (
    <div className="host">
      <div className="preview">
        {snapshot ? (
          <div className="preview-clip">
            <div
              className="preview-frame"
              style={{ transform: `scale(${previewScale})` }}
            >
              <DisplayView snapshot={snapshot} />
            </div>
          </div>
        ) : (
          <p>Sunucuya bağlanıyor…</p>
        )}
      </div>

      <div className="controls">
        <h1>KONTROL</h1>
        {snapshot && !writable ? (
          <div className="readonly">Bu panel izlemede — yazan başka bir host var.</div>
        ) : null}

        <section>
          <h2>Yarışmacılar</h2>
          <div className="names">
            {PLAYER_IDS.map((id) => (
              <label key={id}>
                <span>{LABELS[id]}</span>
                <input
                  value={draft[id]}
                  disabled={!writable}
                  placeholder="İsim"
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, [id]: e.target.value }))
                  }
                  onBlur={(e) => commitName(id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      commitName(id, draft[id]);
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                />
              </label>
            ))}
          </div>
        </section>

        <div className="actions">
          <button
            className="primary"
            disabled={!writable || !socket}
            onClick={() => {
              if (!socket) return;
              for (const id of PLAYER_IDS) {
                sendCommand(socket, { type: "setName", playerId: id, name: draft[id] });
              }
              sendCommand(socket, { type: "showIntro" });
            }}
          >
            İsimleri yansıt
          </button>
          <button
            className="ghost"
            disabled={!writable || !socket || snapshot?.screen === "round1"}
            onClick={() => {
              if (!socket) return;
              sendCommand(socket, { type: "gotoScreen", screen: "round1" });
            }}
          >
            1. tura geç
          </button>
          <button
            className="ghost"
            disabled={!writable || !socket || snapshot?.screen === "round2"}
            onClick={() => {
              if (!socket) return;
              sendCommand(socket, { type: "gotoScreen", screen: "round2" });
            }}
          >
            2. tura geç
          </button>
          <button
            className="ghost"
            disabled={!writable || !socket || snapshot?.screen === "round3"}
            onClick={() => {
              if (!socket) return;
              sendCommand(socket, { type: "gotoScreen", screen: "round3" });
            }}
          >
            3. tur / final
          </button>
          <button
            className="ghost"
            disabled={!writable || !socket || snapshot?.screen === "results"}
            onClick={() => {
              if (!socket) return;
              sendCommand(socket, { type: "gotoScreen", screen: "results" });
            }}
          >
            Sonuç
          </button>
          <button
            className="ghost"
            disabled={!writable || !socket}
            onClick={() => {
              if (!socket) return;
              if (window.confirm("Yarışmayı sıfırla?")) {
                sendCommand(socket, { type: "resetShow" });
                setDraft({ p1: "", p2: "", p3: "", p4: "" });
              }
            }}
          >
            Sıfırla
          </button>
        </div>

        {snapshot?.screen === "round1" && socket ? (
          <HostRound1 snapshot={snapshot} writable={writable} socket={socket} />
        ) : null}
        {snapshot?.screen === "round2" && socket ? (
          <HostRound2 snapshot={snapshot} writable={writable} socket={socket} />
        ) : null}
        {snapshot?.screen === "round3" && socket ? (
          <HostRound3 snapshot={snapshot} writable={writable} socket={socket} />
        ) : null}
        {snapshot?.screen === "suddendeath" && socket ? (
          <HostSuddenDeath snapshot={snapshot} writable={writable} socket={socket} />
        ) : null}
        {snapshot?.screen === "results" && socket ? (
          <HostResults snapshot={snapshot} writable={writable} socket={socket} />
        ) : null}

        {snapshot && socket ? (
          <HostPacks snapshot={snapshot} writable={writable} socket={socket} />
        ) : null}
      </div>

      <div className="status">
        <span>
          LED{" "}
          {snapshot?.host.displayConnected ? (
            <b className="ok">bağlı</b>
          ) : (
            <b className="bad">yok</b>
          )}
        </span>
        <span>
          Buzzer <b className={snapshot?.host.buzzConnected ? "ok" : "bad"}>{snapshot?.host.buzzConnected ?? 0}</b>
        </span>
        <span>Ekran: {snapshot?.screen ?? "…"}</span>
        <span className="hotkeys">D doğru · Y yanlış · N sıradaki · 1–4 oyuncu · Boşluk süre</span>
      </div>
    </div>
  );
}
