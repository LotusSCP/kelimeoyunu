import type { PublicSnapshot } from "shared";
import { formatMs } from "../format";
import { EventOverlay } from "./EventOverlay";
import { PlayerStrip } from "./PlayerStrip";

const VISIBLE = 5;

const LABELS: Record<string, string> = {
  round1: "1. TUR · ELEME · 3 DK",
  round2: "2. TUR · YÜKSELME · 3 DK",
  round3: "3. TUR · BÜYÜK FİNAL · 3 DK",
  suddendeath: "ANİ ÖLÜM · 3 SORU",
};

export function ChainRoundView({ snapshot }: { snapshot: PublicSnapshot }) {
  const visible = snapshot.chain.slice(-VISIBLE);
  const last = visible[visible.length - 1];
  const glow = snapshot.event?.type === "correct" || snapshot.event?.type === "break_ok";
  const low =
    snapshot.timerRemaining != null && snapshot.timerRemaining <= 10_000 && !snapshot.timerPaused;
  const steal = snapshot.screen === "round2";

  return (
    <div className="stage stage-round3">
      <header className="topbar">
        <span className="round-label">{LABELS[snapshot.screen] ?? snapshot.screen}</span>
        {snapshot.timerRemaining != null ? (
          <span className={`round-label r1-time${low ? " low" : ""}`}>
            {formatMs(snapshot.timerRemaining)}
          </span>
        ) : (
          <span className="round-label">{snapshot.chain.length}/3</span>
        )}
      </header>
      <p className="question">{snapshot.question ?? ""}</p>
      <div className="chain-stage">
        {visible.length === 0 ? (
          <span className="chain-empty">Zincir başlıyor</span>
        ) : (
          visible.map((link, i) => (
            <span key={`${link}-${i}`} className="chain-item">
              {i > 0 ? <span className="chain-join">—</span> : null}
              <span
                className={`link${glow && link === last && i === visible.length - 1 ? " link-new" : ""}`}
              >
                {link}
              </span>
            </span>
          ))
        )}
      </div>
      <PlayerStrip
        players={snapshot.players}
        event={snapshot.event}
        focusPlayerId={snapshot.focusPlayerId}
        showLives={false}
        breakPlayerId={steal ? snapshot.break?.breakPlayerId : snapshot.break?.breakPlayerId}
        breakOpen={snapshot.break?.phase === "open"}
      />
      <EventOverlay snapshot={snapshot} />
    </div>
  );
}
