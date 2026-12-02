import { SLOGAN, TITLE, type PublicSnapshot } from "shared";
import { PlayerStrip } from "./PlayerStrip";
import { FinalView } from "./FinalView";
import { ResultsView } from "./ResultsView";
import { Round1View } from "./Round1View";
import { Round2View } from "./Round2View";
import { Round3View } from "./Round3View";
import "./DisplayView.css";

type Props = {
  snapshot: PublicSnapshot;
};

export function DisplayView({ snapshot }: Props) {
  if (snapshot.screen === "round1") {
    return <Round1View snapshot={snapshot} />;
  }
  if (snapshot.screen === "round2") {
    return <Round2View snapshot={snapshot} />;
  }
  if (snapshot.screen === "round3") {
    return <Round3View snapshot={snapshot} />;
  }
  if (snapshot.screen === "final" || snapshot.screen === "suddendeath") {
    return <FinalView snapshot={snapshot} />;
  }
  if (snapshot.screen === "results") {
    return <ResultsView snapshot={snapshot} />;
  }

  const showCards = snapshot.screen !== "idle";

  return (
    <div className={`stage stage-${snapshot.screen === "idle" ? "idle" : "intro"}`}>
      <div className="hero">
        <h1 className="logo">{TITLE}</h1>
        {snapshot.screen !== "idle" ? <p className="slogan">{SLOGAN}</p> : null}
      </div>
      {showCards ? (
        <PlayerStrip
          players={snapshot.players}
          event={snapshot.event}
          focusPlayerId={null}
          showLives={false}
        />
      ) : null}
    </div>
  );
}
