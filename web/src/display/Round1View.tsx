import type { PublicSnapshot } from "shared";
import { ChainRoundView } from "./ChainRoundView";

export function Round1View({ snapshot }: { snapshot: PublicSnapshot }) {
  return <ChainRoundView snapshot={snapshot} />;
}
