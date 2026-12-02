import type { HostSnapshot, PlayerId } from "shared";
import type { Socket } from "socket.io-client";
import { sendCommand } from "../socket";

type Props = {
  snapshot: HostSnapshot;
  writable: boolean;
  socket: Socket;
};

export function HostResults({ snapshot, writable, socket }: Props) {
  const ranked = [...snapshot.players].sort((a, b) => b.score - a.score);
  return (
    <section className="round3-host">
      <h2>Sonuç</h2>
      {ranked.map((p, i) => (
        <div key={p.id} className="strip-row">
          <b>
            {i + 1}. {p.name ?? p.id}
          </b>
          <span>{p.score}</span>
          <span>
            <button
              className="ghost"
              disabled={!writable}
              onClick={() =>
                sendCommand(socket, { type: "adjustScore", playerId: p.id as PlayerId, delta: 1 })
              }
            >
              +1
            </button>
            <button
              className="ghost"
              disabled={!writable}
              onClick={() =>
                sendCommand(socket, { type: "adjustScore", playerId: p.id as PlayerId, delta: -1 })
              }
            >
              −1
            </button>
          </span>
        </div>
      ))}
    </section>
  );
}
