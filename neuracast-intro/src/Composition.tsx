import { Composition } from "remotion";
import { NeuraCastIntro } from "./NeuraCastIntro";

// 3.4s intro + 8s of seamless float loop (2 loop periods of 4s).
const FPS = 30;
const DURATION = Math.round(11.4 * FPS);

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
