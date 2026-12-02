import { useEffect, useState } from "react";

const W = 1920;
const H = 1080;

export function useStageScale() {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const update = () => {
      setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return { scale, width: W, height: H };
}
