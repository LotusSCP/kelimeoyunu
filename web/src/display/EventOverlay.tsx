import type { PublicSnapshot } from "shared";

export function EventOverlay({ snapshot }: { snapshot: PublicSnapshot }) {
  const event = snapshot.event;

  if (snapshot.break?.phase === "open") {
    return (
      <div className="overlay overlay-dim">
        <p className="overlay-title">ZİNCİR KİME GEÇER?</p>
      </div>
    );
  }

  if (snapshot.break?.phase === "locked") {
    const name =
      snapshot.players.find((p) => p.id === snapshot.break?.breakPlayerId)?.name ?? "Yarışmacı";
    return (
      <div className="overlay overlay-dim">
        <p className="overlay-title">{name.toLocaleUpperCase("tr")} ALIYOR</p>
      </div>
    );
  }

  if (!event) return null;

  if (event.type === "eliminated") {
    const name =
      snapshot.players.find((p) => p.id === event.playerId)?.name ?? "Yarışmacı";
    return (
      <div className="overlay overlay-dim">
        <p className="overlay-title">{name.toLocaleUpperCase("tr")} ELENDİ</p>
      </div>
    );
  }

  if (event.type === "first_bonus") {
    const name =
      snapshot.players.find((p) => p.id === event.playerId)?.name ?? "Yarışmacı";
    return (
      <div className="overlay overlay-banner">
        <p className="overlay-title">{name.toLocaleUpperCase("tr")} İLK ZİNCİR</p>
      </div>
    );
  }

  if (event.type === "break_ok") {
    return (
      <div className="overlay overlay-dim overlay-complete">
        <p className="overlay-title">ZİNCİR KIRILDI</p>
      </div>
    );
  }

  if (event.type === "timeout") {
    return (
      <div className="overlay overlay-banner">
        <p className="overlay-title">SÜRE BİTTİ</p>
      </div>
    );
  }

  if (event.type === "chain_complete") {
    return (
      <div className="overlay overlay-dim overlay-complete">
        <p className="overlay-title">ZİNCİR TAMAMLANDI</p>
      </div>
    );
  }

  return null;
}
