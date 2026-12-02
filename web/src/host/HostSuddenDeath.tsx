import type { HostSnapshot } from "shared";
import type { Socket } from "socket.io-client";
import { sendCommand } from "../socket";

export function HostSuddenDeath({
  snapshot,
  writable,
  socket,
}: {
  snapshot: HostSnapshot;
  writable: boolean;
  socket: Socket;
}) {
  const locked = snapshot.break?.breakPlayerId ?? snapshot.host.lockAnswererId;
  return (
    <section className="round3-host">
      <h2>Ani ölüm · 3 soru</h2>
      <p className="host-question">{snapshot.question}</p>
      <p className="host-answer">{snapshot.host.answer ?? "—"}</p>
      <p className="host-next">
        {snapshot.chain.length}/3
        {snapshot.host.nextQuestion ? ` · ${snapshot.host.nextQuestion}` : ""}
      </p>
      <div className="lock-row">
        {snapshot.players
          .filter((p) => !p.eliminated)
          .map((p) => (
            <button
              key={p.id}
              className={locked === p.id ? "lock-btn on" : "lock-btn"}
              disabled={!writable || p.eliminated}
              onClick={() => sendCommand(socket, { type: "buzz", playerId: p.id })}
            >
              {p.name ?? p.id}
            </button>
          ))}
      </div>
      <div className="judge">
        <button
          className="correct"
          disabled={!writable || !locked}
          onClick={() => sendCommand(socket, { type: "correct" })}
        >
          Doğru
        </button>
        <button
          className="wrong"
          disabled={!writable || !locked}
          onClick={() => sendCommand(socket, { type: "wrong" })}
        >
          Yanlış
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
