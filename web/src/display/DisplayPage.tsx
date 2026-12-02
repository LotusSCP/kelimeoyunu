import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { PublicSnapshot } from "shared";
import { connect } from "../socket";
import { DisplayView } from "./DisplayView";
import { useEventSound } from "./useEventSound";
import { useStageScale } from "./useStageScale";
import "./DisplayPage.css";

export function DisplayPage() {
  const { scale, width, height } = useStageScale();
  const [params] = useSearchParams();
  const overlay = params.get("overlay") === "1";
  const [snapshot, setSnapshot] = useState<PublicSnapshot | null>(null);
  const { armed, arm } = useEventSound(snapshot);

  useEffect(() => {
    document.body.classList.add("display-kiosk");
    document.documentElement.classList.toggle("display-overlay", overlay);
    document.body.classList.toggle("display-overlay", overlay);
    const socket = connect("display");
    socket.on("state:public", setSnapshot);
    return () => {
      document.body.classList.remove("display-kiosk");
      document.documentElement.classList.remove("display-overlay");
      document.body.classList.remove("display-overlay");
      socket.disconnect();
    };
  }, [overlay]);

  return (
    <div
      className={overlay ? "display-viewport overlay" : "display-viewport"}
      onPointerDown={() => {
        void arm();
      }}
    >
      {armed ? null : (
        <button type="button" className="sound-arm" onClick={() => void arm()}>
          Sesi aç
        </button>
      )}
      <div
        className="display-stage-clip"
        style={{ width: width * scale, height: height * scale }}
      >
        <div className="display-stage-wrap" style={{ transform: `scale(${scale})` }}>
          {snapshot ? (
            <DisplayView snapshot={snapshot} />
          ) : (
            <div className="stage stage-idle" style={{ width, height }} />
          )}
        </div>
      </div>
    </div>
  );
}
