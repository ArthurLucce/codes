import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DOTS, LETTERS, LOGO_SIZE, STROKES } from "./logoData";

const COLORS = {
  bg: "#120B1C",
  bgGlow: "#2A1747",
  purple: "#BFA1FD",
  purpleLight: "#F1E9FF",
  yellow: "#FFD94C",
  yellowLight: "#FFF8D6",
  cream: "#F8F4EC",
};

// Timeline (in seconds)
const T = {
  strokesStart: 0.3,
  strokeStagger: 0.12,
  strokeDraw: 1.1,
  accentsStart: 1.2,
  lettersStart: 1.9,
  letterStagger: 0.14,
  introEnd: 3.4,
  outroLength: 2.2,
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);

// Icon strokes ordered: purple brain first (largest first), then yellow accents.
const ICON = STROKES.map((s, i) => ({ ...s, i }));
const PURPLE = ICON.filter((s) => s.color === "purple");
const YELLOW = ICON.filter((s) => s.color === "yellow");
// Short yellow strokes on the left are the "spark" rays; the one top-right is the "?".
const isRay = (s: (typeof ICON)[number]) => s.color === "yellow" && s.cx < 500;

const LoopPeriod = 4; // seconds — float + travelling light loop

export const NeuraCastIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  // Outro time: < 0 before the outro, 0..outroLength during it. The outro mirrors the
  // intro and lands exactly on frame 0's state (empty background), so the video loops.
  const outroStart = durationInFrames / fps - T.outroLength;
  const o = t - outroStart;

  // Loop phase starts after the intro; eases in after the intro and back out before the outro.
  const loopT = Math.max(0, t - T.introEnd);
  const loopBlend =
    interpolate(t, [T.introEnd - 0.4, T.introEnd + 0.8], [0, 1], { ...clamp, easing: inOut }) *
    interpolate(o, [-0.9, 0.1], [1, 0], { ...clamp, easing: inOut });
  const phase = (loopT / LoopPeriod) * Math.PI * 2;

  // Logo fits the shorter side.
  const logoPx = Math.min(width, height) * 1.0;

  // Camera: zoom-in settle on the intro, mirrored zoom-out on the outro (back to frame 0).
  const introScale =
    interpolate(t, [0, T.introEnd], [1.12, 1], { ...clamp, easing: outExpo }) *
    interpolate(o, [0, T.outroLength], [1, 1.12], { ...clamp, easing: Easing.bezier(0.7, 0, 0.84, 0) });

  const floatY = Math.sin(phase) * 14 * loopBlend;
  const floatRot = Math.sin(phase + Math.PI / 3) * 1.4 * loopBlend;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: "hidden" }}>
      <Background t={t} o={o} phase={phase} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div
          style={{
            width: logoPx,
            height: logoPx,
            scale: String(introScale),
            translate: `0px ${floatY}px`,
            rotate: `${floatRot}deg`,
          }}
        >
          <svg viewBox={`0 0 ${LOGO_SIZE} ${LOGO_SIZE}`} width="100%" height="100%">
            <defs>
              <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="10" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="22" />
              </filter>
            </defs>

            {/* Separate icon float: the icon bobs a bit more than the wordmark */}
            <g
              style={{
                transformOrigin: "627px 480px",
                translate: `0px ${Math.sin(phase - Math.PI / 2) * 10 * loopBlend}px`,
              }}
            >
              <IconGlow t={t} o={o} loopBlend={loopBlend} />
              {PURPLE.map((s, k) => (
                <DrawStroke
                  key={s.i}
                  s={s}
                  start={T.strokesStart + k * T.strokeStagger}
                  t={t}
                  // brain erases last, in the same order it was drawn
                  exitStart={0.55 + k * 0.09}
                  o={o}
                />
              ))}
              {YELLOW.filter((s) => !isRay(s)).map((s, k) => (
                <DrawStroke
                  key={s.i}
                  s={s}
                  start={T.accentsStart + k * 0.18}
                  t={t}
                  duration={0.8}
                  exitStart={0.25 + k * 0.1}
                  exitDuration={0.6}
                  o={o}
                />
              ))}
              <Rays t={t} o={o} phase={phase} loopBlend={loopBlend} />
              {DOTS.map((d, k) => {
                const p =
                  interpolate(t, [T.accentsStart + 0.7, T.accentsStart + 1.1], [0, 1], {
                    ...clamp,
                    easing: Easing.bezier(0.34, 1.56, 0.64, 1),
                  }) *
                  interpolate(o, [0.1, 0.4], [1, 0], { ...clamp, easing: Easing.bezier(0.36, 0, 0.66, -0.56) });
                const bob = Math.sin(phase * 2 + k) * 6 * loopBlend;
                return (
                  <circle
                    key={k}
                    cx={d.x}
                    cy={d.y + bob}
                    r={d.r * p}
                    fill={COLORS[d.color]}
                  />
                );
              })}
              <TravellingLights loopT={loopT} loopBlend={loopBlend} />
            </g>

            <Wordmark t={t} o={o} phase={phase} loopBlend={loopBlend} />
          </svg>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Draws a stroke along its own path (contour reveal) with a glowing pen tip.
 * On the outro the tail chases the head: the line erases itself along the same path.
 */
const DrawStroke: React.FC<{
  s: (typeof ICON)[number];
  start: number;
  t: number;
  duration?: number;
  o: number;
  exitStart: number;
  exitDuration?: number;
}> = ({ s, start, t, duration = T.strokeDraw, o, exitStart, exitDuration = 0.9 }) => {
  const p = interpolate(t, [start, start + duration], [0, 1], { ...clamp, easing: inOut });
  const e = interpolate(o, [exitStart, exitStart + exitDuration], [0, 1], { ...clamp, easing: inOut });
  if (p <= 0 || e >= 1) return null;
  const color = s.color === "purple" ? COLORS.purple : COLORS.yellow;
  const tip = s.color === "purple" ? COLORS.purpleLight : COLORS.yellowLight;
  const drawing = e <= 0;
  const tipPos = drawing ? p : e;
  const tipOpacity = drawing
    ? interpolate(p, [0, 0.05, 0.9, 1], [0, 1, 1, 0])
    : interpolate(e, [0, 0.1, 0.95, 1], [0, 1, 1, 0]);
  return (
    <g>
      <path
        d={s.d}
        fill="none"
        stroke={color}
        strokeWidth={s.width}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={`${Math.max(0, p - e)} 2`}
        strokeDashoffset={-e}
      />
      {/* pen tip: a short bright dash riding at the head of the line */}
      <path
        d={s.d}
        fill="none"
        stroke={tip}
        strokeWidth={s.width * 0.55}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={`0.0001 2`}
        strokeDashoffset={-tipPos}
        opacity={tipOpacity}
        filter="url(#glow)"
      />
    </g>
  );
};

/** After the intro, bright comets keep running along every stroke of the monogram. */
const TravellingLights: React.FC<{ loopT: number; loopBlend: number }> = ({
  loopT,
  loopBlend,
}) => {
  if (loopBlend <= 0) return null;
  return (
    <g style={{ mixBlendMode: "screen" }}>
      {ICON.filter((s) => s.len > 120).map((s, k) => {
        // Every comet travels one full lap per LoopPeriod (or 2x for short ones) → seamless loop.
        const laps = s.len > 400 ? 1 : 2;
        const raw = ((loopT / LoopPeriod) * laps + k * 0.37) % 1;
        const pos = k % 2 === 0 ? raw : 1 - raw; // alternate direction
        const seg = Math.min(0.35, 140 / s.len);
        const x = -seg + pos * (1 + seg); // head enters at start, exits fully at end
        const light = s.color === "purple" ? COLORS.purpleLight : COLORS.yellowLight;
        return (
          <g key={s.i} opacity={loopBlend}>
            <path
              d={s.d}
              fill="none"
              stroke={light}
              strokeWidth={s.width * 0.42}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${seg} ${1 + 2 * seg}`}
              strokeDashoffset={-x}
              filter="url(#glow)"
              opacity={0.95}
            />
          </g>
        );
      })}
    </g>
  );
};

/** Spark rays: pop out from the brain, then twinkle in the loop. */
const Rays: React.FC<{ t: number; o: number; phase: number; loopBlend: number }> = ({
  t,
  o,
  phase,
  loopBlend,
}) => {
  const rays = ICON.filter(isRay);
  const center = { x: 560, y: 470 };
  return (
    <g>
      {rays.map((s, k) => {
        const start = T.accentsStart + 0.4 + k * 0.08;
        const exit = 0.05 + (rays.length - 1 - k) * 0.06;
        const p =
          interpolate(t, [start, start + 0.5], [0, 1], {
            ...clamp,
            easing: Easing.bezier(0.34, 1.56, 0.64, 1),
          }) *
          // mirror of the pop: anticipate slightly, then get sucked back into the brain
          interpolate(o, [exit, exit + 0.45], [1, 0], {
            ...clamp,
            easing: Easing.bezier(0.36, 0, 0.66, -0.56),
          });
        const dx = (s.cx - center.x) * (1 - p) * 0.35;
        const dy = (s.cy - center.y) * (1 - p) * 0.35;
        const twinkle = 1 + Math.sin(phase * 2 + k * 1.3) * 0.12 * loopBlend;
        const pushOut = Math.max(0, Math.sin(phase * 2 + k * 1.3)) * 10 * loopBlend;
        const len = Math.hypot(s.cx - center.x, s.cy - center.y);
        const ox = ((s.cx - center.x) / len) * pushOut;
        const oy = ((s.cy - center.y) / len) * pushOut;
        return (
          <g
            key={s.i}
            style={{
              transformOrigin: `${s.cx}px ${s.cy}px`,
              scale: String(p * twinkle),
              translate: `${-dx + ox}px ${-dy + oy}px`,
            }}
            opacity={p > 0.001 ? 1 : 0}
          >
            <path
              d={s.d}
              fill="none"
              stroke={COLORS.yellow}
              strokeWidth={s.width}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </g>
  );
};

/** Wordmark: each letter group traces its outline, then fills in with a small bounce. */
const Wordmark: React.FC<{ t: number; o: number; phase: number; loopBlend: number }> = ({
  t,
  o,
  phase,
  loopBlend,
}) => {
  return (
    <g>
      {LETTERS.map((l, k) => {
        const start = T.lettersStart + k * T.letterStagger;
        // Outro mirrors the intro: fill drains, the outline unwinds and the letter sinks.
        const exit = k * 0.1;
        const outline = interpolate(t, [start, start + 0.7], [0, 1], { ...clamp, easing: inOut });
        const erase = interpolate(o, [exit + 0.25, exit + 0.85], [0, 1], { ...clamp, easing: inOut });
        const fill =
          interpolate(t, [start + 0.45, start + 0.85], [0, 1], { ...clamp, easing: outExpo }) *
          interpolate(o, [exit, exit + 0.35], [1, 0], { ...clamp, easing: inOut });
        const rise =
          interpolate(t, [start, start + 0.9], [40, 0], {
            ...clamp,
            easing: Easing.bezier(0.34, 1.4, 0.64, 1),
          }) +
          interpolate(o, [exit, exit + 0.85], [0, 40], {
            ...clamp,
            easing: Easing.bezier(0.36, 0, 0.66, -0.4),
          });
        const color = l.color === "cream" ? COLORS.cream : COLORS.yellow;
        const wave = Math.sin(phase * 1 - k * 0.6) * 4 * loopBlend;
        if (outline <= 0 || erase >= 1) return null;
        return (
          <g key={k} style={{ translate: `0px ${rise + wave}px` }}>
            <path d={l.d} fill={color} fillRule="evenodd" opacity={fill} />
            <path
              d={l.d}
              fill="none"
              stroke={color}
              strokeWidth={5}
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={`${Math.max(0, outline - erase)} 2`}
              strokeDashoffset={-erase}
              opacity={1 - fill * 0.85}
            />
          </g>
        );
      })}
    </g>
  );
};

/** Soft purple halo behind the brain that breathes in the loop. */
const IconGlow: React.FC<{ t: number; o: number; loopBlend: number }> = ({ t, o, loopBlend }) => {
  const appear =
    interpolate(t, [1.2, 3], [0, 0.22], { ...clamp, easing: outExpo }) *
    interpolate(o, [0.3, 1.3], [1, 0], { ...clamp, easing: inOut });
  const breathe = 1 + Math.sin(t * Math.PI * 0.5) * 0.06 * loopBlend;
  return (
    <circle
      cx={610}
      cy={520}
      r={260 * breathe}
      fill={COLORS.purple}
      opacity={appear}
      filter="url(#softGlow)"
      style={{ mixBlendMode: "screen" }}
    />
  );
};

/** Background: radial vignette + slowly orbiting contour rings. */
const Background: React.FC<{ t: number; o: number; phase: number }> = ({ t, o, phase }) => {
  const { width, height } = useVideoConfig();
  // Ends fully transparent → identical to frame 0, so the last frame wraps onto the first.
  const appear =
    interpolate(t, [0, 1], [0, 1], clamp) *
    interpolate(o, [T.outroLength - 1, T.outroLength], [1, 0], { ...clamp, easing: inOut });
  const rings = [0, 1, 2, 3];
  const base = Math.min(width, height);
  return (
    <AbsoluteFill style={{ opacity: appear }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 45%, ${COLORS.bgGlow} 0%, ${COLORS.bg} 60%)`,
        }}
      />
      <svg width={width} height={height} style={{ position: "absolute" }}>
        {rings.map((k) => {
          const grow =
            interpolate(t, [0.1 + k * 0.15, 1.6 + k * 0.15], [0, 1], { ...clamp, easing: outExpo }) *
            interpolate(o, [0.6 + (3 - k) * 0.12, T.outroLength - 0.05], [1, 0], {
              ...clamp,
              easing: inOut,
            });
          const r = base * (0.36 + k * 0.1) * (1 + Math.sin(phase + k) * 0.01);
          return (
            <circle
              key={k}
              cx={width / 2}
              cy={height * 0.46}
              r={r}
              fill="none"
              stroke={k % 2 ? COLORS.yellow : COLORS.purple}
              strokeOpacity={0.12 - k * 0.02}
              strokeWidth={2}
              strokeDasharray={`${r * 0.6} ${r * 0.25}`}
              strokeDashoffset={-phase * r * 0.15 * (k % 2 ? 1 : -1)}
              opacity={grow}
              style={{
                transformOrigin: `${width / 2}px ${height * 0.46}px`,
                scale: String(0.8 + grow * 0.2),
              }}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
