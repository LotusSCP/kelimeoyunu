import type { PublicSnapshot } from "shared";
import { ChainRoundView } from "./ChainRoundView";

export function FinalView({ snapshot }: { snapshot: PublicSnapshot }) {
  return <ChainRoundView snapshot={snapshot} />;
}
