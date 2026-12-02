import type { HostSnapshot } from "shared";
import type { Socket } from "socket.io-client";
import { formatMs } from "../format";
import { sendCommand } from "../socket";

type Props = {
  snapshot: HostSnapshot;
  writable: boolean;
  socket: Socket;
  title: string;
  steal?: boolean;
};

export function HostChainTurn({ snapshot, writable, socket, title, steal }: Props) {
  const focus = snapshot.players.find((p) => p.id === snapshot.focusPlayerId);
  const phase = snapshot.break?.phase ?? null;
  const playing = !phase;
  const done = Boolean(focus?.hadTurn);
  const canStart = playing && snapshot.timerPaused && !done;

  return (
    <section className="round3-host">
      <h2>
        {title} · {focus?.name ?? snapshot.focusPlayerId ?? "—"}
      </h2>
      <p className="host-question">{snapshot.question}</p>
      <p className="host-answer">{snapshot.host.answer ?? "—"}</p>
      <p className="host-next">
        {snapshot.timerRemaining != null ? formatMs(snapshot.timerRemaining) : ""}
        {snapshot.timerPaused ? " · duruyor" : ""}
        {snapshot.host.nextQuestion ? ` · ${snapshot.host.nextQuestion}` : ""}
      </p>
      <div className="judge">
        <button
          className="primary"
          disabled={!writable || !canStart}
          onClick={() => sendCommand(socket, { type: "startFocusTimer" })}
        >
          Süreyi başlat
        </button>
        <button
          className="correct"
          disabled={!writable || !playing || done}
          onClick={() => sendCommand(socket, { type: "correct" })}
        >
          Doğru +10
        </button>
        <button
          className="wrong"
          disabled={!writable || !playing || done}
          onClick={() => sendCommand(socket, { type: "wrong" })}
        >
          Yanlış (açıkla, devam)
        </button>
        {steal ? (
          <button
            className="wrong"
            disabled={!writable || !playing || done}
            onClick={() => sendCommand(socket, { type: "breakOpen" })}
          >
            Bilemedi → zincir geçer
          </button>
        ) : null}
      </div>

      {steal && phase === "open" ? (
        <div className="lock-row">
          {snapshot.players
            .filter((p) => p.id !== snapshot.focusPlayerId && !p.eliminated && !snapshot.host.blockedThisLink.includes(p.id))
            .map((p) => (
              <button
                key={p.id}
                className="lock-btn"
                disabled={!writable}
                onClick={() => sendCommand(socket, { type: "breakLock", playerId: p.id })}
              >
                {p.name ?? p.id} alıyor
              </button>
            ))}
          <button className="ghost" disabled={!writable} onClick={() => sendCommand(socket, { type: "breakClose" })}>
            Vazgeç
          </button>
        </div>
      ) : null}

      {steal && phase === "locked" ? (
        <div className="judge">
          <button className="correct" disabled={!writable} onClick={() => sendCommand(socket, { type: "breakOk" })}>
            Doğru — zincir ona
          </button>
          <button className="wrong" disabled={!writable} onClick={() => sendCommand(socket, { type: "breakFail" })}>
            Yanlış — diğerleri bassın
          </button>
        </div>
      ) : null}

      <div className="judge">
        {snapshot.players
          .filter((p) => !p.eliminated)
          .map((p) => (
            <button
              key={p.id}
              className={snapshot.focusPlayerId === p.id ? "lock-btn on" : "lock-btn"}
              disabled={!writable || p.hadTurn}
              onClick={() => sendCommand(socket, { type: "setFocus", playerId: p.id })}
            >
              {p.name ?? p.id}
              {p.hadTurn ? " ✓" : ""}
            </button>
          ))}
        <button className="ghost" disabled={!writable} onClick={() => sendCommand(socket, { type: "nextPlayer" })}>
          Sıradaki / turu bitir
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
