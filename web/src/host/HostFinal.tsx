import { PLAYER_IDS, type HostSnapshot, type PlayerId } from "shared";
import type { Socket } from "socket.io-client";
import { formatMs } from "../format";
import { sendCommand } from "../socket";

type Props = {
  snapshot: HostSnapshot;
  writable: boolean;
  socket: Socket;
};

export function HostFinal({ snapshot, writable, socket }: Props) {
  const focus = snapshot.players.find((p) => p.id === snapshot.focusPlayerId);
  const running = !snapshot.timerPaused;
  const locked = Boolean(focus?.locked);

  return (
    <section className="round3-host">
      <h2>Büyük final · {focus?.name ?? "—"}</h2>
      <div className="lock-row">
        {PLAYER_IDS.map((id) => {
          const p = snapshot.players.find((x) => x.id === id)!;
          return (
            <button
              key={id}
              className={snapshot.focusPlayerId === id ? "lock-btn on" : "lock-btn"}
              disabled={!writable}
              onClick={() => sendCommand(socket, { type: "gotoFinal", playerId: id as PlayerId })}
            >
              {p.name ?? id}
            </button>
          );
        })}
      </div>
      <p className="host-question">{snapshot.question}</p>
      <p className="host-answer">{snapshot.host.answer ?? "—"}</p>
      <p className="host-next">
        {formatMs(snapshot.timerRemaining ?? 0)}
        {snapshot.timerPaused ? " · duruyor" : ""}
        {snapshot.host.nextQuestion ? ` · ${snapshot.host.nextQuestion}` : ""}
      </p>
      <div className="judge">
        <button
          className="primary"
          disabled={!writable || running || locked}
          onClick={() => sendCommand(socket, { type: "startFocusTimer" })}
        >
          Süreyi başlat
        </button>
        <button
          className="correct"
          disabled={!writable || locked}
          onClick={() => sendCommand(socket, { type: "correct" })}
        >
          Doğru
        </button>
        <button
          className="wrong"
          disabled={!writable || locked}
          onClick={() => sendCommand(socket, { type: "wrong" })}
        >
          Yanlış
        </button>
        <button
          className="ghost"
          disabled={!writable || locked || !focus?.jokers.skip}
          onClick={() => sendCommand(socket, { type: "joker", kind: "skip" })}
        >
          Atla
        </button>
        <button
          className="ghost"
          disabled={!writable || locked || !focus?.jokers.hint}
          onClick={() => sendCommand(socket, { type: "joker", kind: "hint" })}
        >
          İpucu
        </button>
        <button
          className="ghost"
          disabled={!writable}
          onClick={() => sendCommand(socket, { type: "gotoScreen", screen: "results" })}
        >
          Sonuç ekranı
        </button>
        <button
          className="ghost"
          disabled={!writable || !snapshot.host.canUndo}
          onClick={() => sendCommand(socket, { type: "undo" })}
        >
          Geri al
        </button>
      </div>
    </section>
  );
}
