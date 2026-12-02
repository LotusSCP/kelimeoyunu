import type { PublicSnapshot } from "shared";
import { ChainRoundView } from "./ChainRoundView";

export function Round3View({ snapshot }: { snapshot: PublicSnapshot }) {
  return <ChainRoundView snapshot={snapshot} />;
}
