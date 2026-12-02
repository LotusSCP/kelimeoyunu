import type { PublicEvent, PublicPlayer } from "shared";

type Props = {
  players: PublicPlayer[];
  event: PublicEvent | null;
  focusPlayerId: string | null;
  showLives: boolean;
  breakPlayerId?: string | null;
  breakOpen?: boolean;
};

export function PlayerStrip({
  players,
  event,
  focusPlayerId,
  showLives,
  breakPlayerId,
  breakOpen,
}: Props) {
  return (
    <div className="cards">
      {players.map((player) => {
        const named =
          event?.type === "player_named" && event.playerId === player.id;
        const wrong =
          (event?.type === "wrong" || event?.type === "break_fail") &&
          event.playerId === player.id;
        const active = focusPlayerId === player.id && !breakOpen;
        const breaking = breakPlayerId === player.id;
        const waiting = Boolean(breakOpen) && player.id !== focusPlayerId && !player.locked;
        const classes = [
          "card",
          named ? "named-pulse" : "",
          wrong ? "wrong-pulse" : "",
          active ? "active" : "",
          breaking ? "breaking" : "",
          waiting && !breaking ? "waiting-break" : "",
          player.eliminated ? "eliminated" : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <article key={player.id} className={classes}>
            <div className={`card-name${player.name ? "" : " placeholder"}`}>
              {player.name ?? "???"}
              {player.eliminated ? <span className="eliminated-tag">ELENDİ</span> : null}
            </div>
            <div className="card-meta">
              <span className="card-score">{player.score}</span>
              {showLives ? (
                <span className="lives">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className={i < player.lives ? "full" : "empty"}>
                      ♥
                    </span>
                  ))}
                </span>
              ) : null}
            </div>
            {player.hadTurn ? <div className="jokers">sıra bitti</div> : null}
          </article>
        );
      })}
    </div>
  );
}
