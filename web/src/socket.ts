import { io, type Socket } from "socket.io-client";
import type { ClientRole, Command, HostSnapshot, PublicSnapshot } from "shared";

export function connect(role: ClientRole): Socket {
  return io({
    query: { role },
    autoConnect: true,
  });
}

export function sendCommand(socket: Socket, command: Command) {
  socket.emit("host:command", command);
}

export type { HostSnapshot, PublicSnapshot };
