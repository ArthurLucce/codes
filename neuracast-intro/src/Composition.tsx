import { Composition } from "remotion";
import { NeuraCastIntro } from "./NeuraCastIntro";
import { Abertura, ABERTURA_FPS, ABERTURA_SECONDS, AberturaProps } from "./abertura/Abertura";

// 3.4s intro + 8s float loop + 2.2s outro that lands back on frame 0 → loopable video.
const FPS = 30;
const DURATION = Math.round(13.6 * FPS);

const aberturaDefaults: AberturaProps = { music: "neuracast-theme.mp3", musicStartSec: 0 };

export const MyComposition = () => {
  return (
    <>
      <Composition
        id="NeuraCastAbertura"
        component={Abertura}
        durationInFrames={ABERTURA_SECONDS * ABERTURA_FPS}
        fps={ABERTURA_FPS}
        width={1920}
        height={1080}
        defaultProps={aberturaDefaults}
      />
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
