import { SLOGAN, TITLE, type PublicSnapshot } from "shared";

export function ResultsView({ snapshot }: { snapshot: PublicSnapshot }) {
  const ranked = [...snapshot.players].sort((a, b) => b.score - a.score);
  const winner = ranked[0];
  const crumbs = snapshot.chain.slice(-6);

  return (
    <div className="stage stage-results">
      <p className="results-chain">
        {crumbs.map((link, i) => (
          <span key={`${link}-${i}`}>
            {i > 0 ? " — " : ""}
            {link}
          </span>
        ))}
      </p>
      <h1 className="results-winner">{winner?.name ?? TITLE}</h1>
      <p className="slogan">{SLOGAN}</p>
      <ol className="standings">
        {ranked.map((player, i) => (
          <li key={player.id} className={i === 0 ? "first" : ""}>
            <span className="pos">{i + 1}</span>
            <span className="who">{player.name ?? player.id}</span>
            <span className="pts">{player.score}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
