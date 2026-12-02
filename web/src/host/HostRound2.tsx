import type { HostSnapshot } from "shared";
import type { Socket } from "socket.io-client";
import { HostChainTurn } from "./HostChainTurn";

export function HostRound2(props: { snapshot: HostSnapshot; writable: boolean; socket: Socket }) {
  return <HostChainTurn {...props} title="2. Tur" steal />;
}
