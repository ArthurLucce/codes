import { Composition } from "remotion";
import { NeuraCastIntro } from "./NeuraCastIntro";

// 3.4s intro + 8s float loop + 2.2s outro that lands back on frame 0 → loopable video.
const FPS = 30;
const DURATION = Math.round(13.6 * FPS);

export const MyComposition = () => {
  return (
    <>
      <Composition
        id="NeuraCastIntro"
        component={NeuraCastIntro}
        durationInFrames={DURATION}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="NeuraCastIntroSquare"
        component={NeuraCastIntro}
        durationInFrames={DURATION}
        fps={FPS}
        width={1080}
        height={1080}
      />
    </>
  );
};
