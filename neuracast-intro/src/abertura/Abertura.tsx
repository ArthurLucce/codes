import "@fontsource/fredoka/600.css";
import "@fontsource/fredoka/700.css";
import { Audio } from "@remotion/media";
import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  Easing,
  interpolate,
  interpolateColors,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DOTS, LETTERS, STROKES } from "../logoData";
import {
  arcPts,
  bubbleR,
  circleR,
  lerp,
  lerpPts,
  mixRadial,
  N,
  Pt,
  Radial,
  radialPts,
  samplePath,
  squareR,
  toD,
  transformPts,
  triangleR,
} from "./morph";

// ───────────────────────── Config ─────────────────────────

/**
 * Tempo of the soundtrack (public/neuracast-theme.mp3 — measured at ~139 BPM).
 * offsetSec = first beat in video time. The track's drop lands at DROP (ring → brain).
 */
export const MUSIC = { bpm: 139, offsetSec: 0.055 };
const DROP = 12.57;

export const ABERTURA_FPS = 30;
export const ABERTURA_SECONDS = 22;

export type AberturaProps = {
  /** File inside public/, e.g. "paris-in-lake.mp3". null = no soundtrack. */
  music: string | null;
  musicStartSec: number;
};

const C = {
  ink: "#120B1C",
  purple: "#BFA1FD",
  purpleLight: "#F1E9FF",
  yellow: "#FFD94C",
  yellowLight: "#FFF8D6",
  cream: "#F8F4EC",
};

const W = 1920;
const H = 1080;
const CX = W / 2;
const CY = H / 2;

// Logo space (1254×1254 viewBox of the logo) → screen.
const LS = 0.8;
const LTX = CX - 627 * LS;
const LTY = 20;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inExpo = Easing.bezier(0.7, 0, 0.84, 0);
const outBack = Easing.bezier(0.34, 1.56, 0.64, 1);
const snap = Easing.bezier(0.8, 0, 0.2, 1);

const ramp = (t: number, a: number, b: number, easing = inOut) =>
  interpolate(t, [a, b], [0, 1], { ...clamp, easing });

const beat = 60 / MUSIC.bpm;
/** 1 on each beat, decaying quickly. */
const pulse = (t: number) => {
  const ph = (((t - MUSIC.offsetSec) % beat) + beat) % beat;
  return Math.exp(-(ph / beat) * 6);
};

// ───────────────────────── Logo geometry ─────────────────────────

const ICON = STROKES.map((s, i) => ({ ...s, i }));
const QUESTION = ICON.find((s) => s.color === "yellow" && s.cx > 850)!;
const RAYS = ICON.filter((s) => s.color === "yellow" && s.cx < 500);
const BRAIN = ICON.filter((s) => s !== QUESTION && !RAYS.includes(s));
const BRAIN_C: Pt = [606, 520];

const Q_PTS = samplePath(QUESTION.d);
const Q_DOT = DOTS[0];

// Each brain stroke starts life as an arc of one ring; arcs are assigned by angle so the
// pieces travel as little as possible while morphing.
const BRAIN_MORPH = (() => {
  const withAngle = BRAIN.map((s) => ({
    s,
    a: Math.atan2(s.cy - BRAIN_C[1], s.cx - BRAIN_C[0]),
  })).sort((x, y) => x.a - y.a);
  const M = withAngle.length;
  const slice = (Math.PI * 2) / M;
  return withAngle.map(({ s }, k) => {
    const a0 = -Math.PI + k * slice + 0.08;
    const a1 = a0 + slice - 0.16;
    const arc = arcPts(BRAIN_C[0], BRAIN_C[1], 330, a0, a1);
    let pts = samplePath(s.d);
    const dist = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (dist(pts[0], arc[0]) + dist(pts[N - 1], arc[N - 1]) > dist(pts[N - 1], arc[0]) + dist(pts[0], arc[N - 1])) {
      pts = [...pts].reverse();
    }
    return { s, k, a0, a1, pts };
  });
})();

// ───────────────────────── Root ─────────────────────────

export const Abertura: React.FC<AberturaProps> = ({ music, musicStartSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  useFontsReady();

  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden", fontFamily: "Fredoka" }}>
      {music ? (
        <Audio
          src={staticFile(music)}
          trimBefore={Math.round(musicStartSec * fps)}
          // fade-out, echo and reverb tail are baked into the audio file
        />
      ) : null}

      <Backgrounds t={t} />

      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
        <defs>
          <filter id="neon" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="8" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id="lettersClip">
            <rect x={0} y={770} width={1254} height={250} />
          </clipPath>
        </defs>
        <Squiggles t={t} />
        <WaveToBubble t={t} />
        <LogoSpace t={t} />
        <DropImpact t={t} />
      </svg>

      <Words t={t} />
      <PodcastLabel t={t} />
    </AbsoluteFill>
  );
};

const useFontsReady = () => {
  const [handle] = useState(() => delayRender("Loading Fredoka"));
  useEffect(() => {
    Promise.all([
      document.fonts.load('700 100px "Fredoka"'),
      document.fonts.load('600 100px "Fredoka"'),
    ])
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);
};

// ───────────────────────── Backgrounds: colour swaps ─────────────────────────

type Bg =
  | { at: number; dur: number; color: string; kind: "circle"; x: number; y: number }
  | { at: number; dur: number; color: string; kind: "wipe" };

const BACKGROUNDS: Bg[] = [
  { at: 2.9, dur: 0.7, color: C.purple, kind: "circle", x: CX, y: CY },
  { at: 5.9, dur: 0.45, color: C.yellow, kind: "wipe" },
  { at: 7.35, dur: 0.55, color: C.cream, kind: "circle", x: W, y: H },
  { at: 8.75, dur: 0.6, color: C.ink, kind: "circle", x: CX, y: CY },
];

const Backgrounds: React.FC<{ t: number }> = ({ t }) => {
  return (
    <>
      {BACKGROUNDS.map((b, i) => {
        const p = ramp(t, b.at, b.at + b.dur, b.kind === "wipe" ? snap : outExpo);
        if (p <= 0) return null;
        // once the next layer fully covers this one, stop drawing it
        const next = BACKGROUNDS[i + 1];
        if (next && t > next.at + next.dur) return null;
        const clip =
          b.kind === "circle"
            ? `circle(${p * Math.hypot(Math.max(b.x, W - b.x), Math.max(b.y, H - b.y))}px at ${b.x}px ${b.y}px)`
            : (() => {
                const x = lerp(-400, W + 400, p);
                return `polygon(0px 0px, ${x + 300}px 0px, ${x - 300}px ${H}px, 0px ${H}px)`;
              })();
        return <AbsoluteFill key={i} style={{ backgroundColor: b.color, clipPath: clip }} />;
      })}
    </>
  );
};

// ───────────────────────── Scene 1–2: sound wave → circle → speech bubble ─────────────────────────

const WaveToBubble: React.FC<{ t: number }> = ({ t }) => {
  if (t > 5.1) return null;
  const draw = ramp(t, 0.1, 0.9, outExpo);
  const amp = ramp(t, 0.7, 1.5, outExpo) * 120 * (0.55 + 0.45 * pulse(t));

  const wave = (freq: number, phase: number, a: number): Pt[] =>
    Array.from({ length: N }, (_, i) => {
      const u = i / (N - 1);
      return [160 + 1600 * u, CY + a * Math.sin(Math.PI * 2 * freq * u + phase) * Math.sin(Math.PI * u)];
    });

  const toCircle = ramp(t, 2.15, 2.9, inOut);
  const toBubble = ramp(t, 3.5, 4.1, outBack);
  const squash = t > 2.9 && t < 3.5 ? pulse(t) * 0.1 : 0;
  const radial = mixRadial(circleR, bubbleR, toBubble);
  const shape: Radial = (th) => radial(th);
  const R = 170;
  let pts: Pt[];
  if (t < 2.9) {
    pts = lerpPts(wave(3, t * 6, amp * (1 - toCircle)), radialPts(circleR, CX, CY, R, Math.PI), toCircle);
  } else {
    pts = radialPts(shape, CX, CY, R, Math.PI).map(([x, y]) => [
      CX + (x - CX) * (1 + squash),
      CY + (y - CY) * (1 - squash),
    ]);
  }
  // zoom *through* the bubble into the next scene
  const zoom = interpolate(t, [4.55, 5.05], [1, 18], { ...clamp, easing: inExpo });
  const zc: Pt = [CX, CY];
  pts = pts.map(([x, y]) => [zc[0] + (x - zc[0]) * zoom, zc[1] + (y - zc[1]) * zoom]);

  const color = interpolateColors(t, [2.85, 3.1], [C.yellow, C.ink]);
  const width = interpolate(t, [2.4, 3.2], [9, 24], clamp) * (t > 4.55 ? zoom * 0.6 : 1);
  const ghosts = ramp(t, 0.9, 1.5) * (1 - ramp(t, 1.9, 2.4));

  return (
    <g>
      {[
        { f: 2, p: 1.3, a: 0.8, c: C.purple },
        { f: 4, p: 2.4, a: 0.6, c: C.purple },
        { f: 5, p: 0.6, a: 0.45, c: C.cream },
      ].map((g, k) => (
        <path
          key={k}
          d={toD(wave(g.f, t * (4 + k) + g.p, amp * g.a))}
          fill="none"
          stroke={g.c}
          strokeWidth={5}
          strokeLinecap="round"
          opacity={ghosts * (0.6 - k * 0.12)}
        />
      ))}
      <path
        d={toD(pts, t >= 2.9)}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={`${draw} 2`}
      />
      {/* "typing…" dots inside the bubble */}
      {[0, 1, 2].map((k) => {
        const s = ramp(t, 3.95 + k * 0.08, 4.25 + k * 0.08, outBack) * (1 - ramp(t, 4.45, 4.6));
        const hop = Math.max(0, Math.sin((t - 4.1) * 10 - k * 0.9)) * 18;
        return <circle key={k} cx={CX - 60 + k * 60} cy={CY - hop} r={17 * s} fill={C.ink} />;
      })}
    </g>
  );
};

// ───────────────────────── Scene 3: kinetic words ─────────────────────────

type WordStyle = "solid" | "outline" | "shadow";
const WORDS: { text: string; start: number; end: number; style: WordStyle }[] = [
  { text: "PENSE", start: 4.95, end: 5.95, style: "solid" },
  { text: "PERGUNTE", start: 6.0, end: 7.35, style: "outline" },
  { text: "CONVERSE", start: 7.45, end: 8.75, style: "shadow" },
];

const wordStyle = (s: WordStyle): React.CSSProperties => {
  if (s === "solid") return { color: C.ink };
  if (s === "outline") return { color: "transparent", WebkitTextStroke: `7px ${C.ink}` };
  return { color: C.purple, textShadow: `12px 12px 0 ${C.ink}`, WebkitTextStroke: `5px ${C.ink}` };
};

const Words: React.FC<{ t: number }> = ({ t }) => {
  if (t < 4.9 || t > 9.3) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", perspective: 900 }}>
      {WORDS.map((w, wi) => {
        if (t < w.start - 0.1 || t > w.end + 0.8) return null;
        const last = wi === WORDS.length - 1;
        return (
          <div
            key={w.text}
            style={{
              position: "absolute",
              display: "flex",
              fontSize: 250,
              fontWeight: 700,
              letterSpacing: "0.02em",
              lineHeight: 1,
              ...wordStyle(w.style),
            }}
          >
            {w.text.split("").map((ch, k) => {
              const inP = ramp(t, w.start + k * 0.04, w.start + k * 0.04 + 0.5, outBack);
              const outP = ramp(t, w.end - 0.08 + k * 0.03, w.end + 0.22 + k * 0.03, Easing.in(Easing.quad));
              const fromCenter = k - (w.text.length - 1) / 2;
              return (
                <span
                  key={k}
                  style={{
                    display: "inline-block",
                    transformOrigin: "50% 60%",
                    opacity: interpolate(inP, [0, 0.3], [0, 1], clamp) * (last ? 1 : 1 - outP),
                    rotate: `x ${(1 - inP) * 95 - (last ? 0 : outP * 95)}deg`,
                    translate: last
                      ? `${-fromCenter * 150 * outP}px ${(1 - inP) * 120}px`
                      : `0px ${(1 - inP) * 120 - outP * 90}px`,
                    scale: String(last ? 1 - outP : 1),
                  }}
                >
                  {ch}
                </span>
              );
            })}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Big moving curves behind the words; their colour follows the background swaps. */
const Squiggles: React.FC<{ t: number }> = ({ t }) => {
  if (t < 4.9 || t > 9.2) return null;
  const draw = ramp(t, 5.0, 5.7, outExpo);
  const erase = ramp(t, 8.55, 9.0, inExpo);
  const top = interpolateColors(t, [5.9, 6.2, 7.35, 7.7], [C.yellow, C.purple, C.purple, C.purple]);
  const bottom = interpolateColors(t, [5.9, 6.2, 7.35, 7.7], [C.yellow, C.cream, C.cream, C.yellow]);
  const curve = (y: number, amp: number, freq: number, ph: number): string => {
    const pts: Pt[] = Array.from({ length: 90 }, (_, i) => {
      const u = i / 89;
      return [-80 + (W + 160) * u, y + amp * (1 + 0.35 * pulse(t)) * Math.sin(Math.PI * 2 * freq * u + ph)];
    });
    return toD(pts);
  };
  return (
    <g>
      {[
        { y: 190, a: 55, f: 2.2, p: t * 2.6, c: top },
        { y: 900, a: 60, f: 1.7, p: -t * 2.2, c: bottom },
      ].map((s, k) => (
        <path
          key={k}
          d={curve(s.y, s.a, s.f, s.p)}
          fill="none"
          stroke={s.c}
          strokeWidth={30}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${draw - erase} 2`}
          strokeDashoffset={-erase}
        />
      ))}
    </g>
  );
};

// ───────────────────────── Scenes 4–6 (logo space) ─────────────────────────

const LogoSpace: React.FC<{ t: number }> = ({ t }) => {
  if (t < 8.9) return null;
  const float = ramp(t, 16.6, 17.6);
  const fy = Math.sin(((t - 16.6) / 4) * Math.PI * 2) * 12 * float;
  return (
    <g transform={`translate(${LTX} ${LTY + fy}) scale(${LS})`}>
      <Shapes t={t} />
      <Question t={t} />
      <Brain t={t} />
      <Rays t={t} />
      <Wordmark t={t} />
    </g>
  );
};

const SHAPES: Radial[] = [circleR, squareR, triangleR];
const PALETTE = [C.purple, C.yellow, C.cream];
const SHAPE_STEPS = [9.55, 9.98, 10.41, 10.85]; // on the beat

const Shapes: React.FC<{ t: number }> = ({ t }) => {
  if (t > 12.2) return null;
  const merge = ramp(t, 11.25, 11.7, snap);
  const outline = ramp(t, 10.41, 10.65);
  return (
    <g>
      {[0, 1, 2].map((j) => {
        const enter = ramp(t, 9.05 + j * 0.1, 9.55 + j * 0.1, outBack);
        // current step + morph progress
        let step = 0;
        let m = 0;
        SHAPE_STEPS.forEach((s, i) => {
          const p = ramp(t, s, s + 0.32, snap);
          if (p > 0) {
            step = i;
            m = p;
          }
        });
        const from = SHAPES[(j + step) % 3];
        const to = SHAPES[(j + step + 1) % 3];
        const started = t >= SHAPE_STEPS[0];
        let f = started ? mixRadial(from, to, m) : SHAPES[j % 3];
        f = mixRadial(f, circleR, merge);
        const rot = (started ? step + m : 0) * (Math.PI / 2) * (j % 2 ? -1 : 1) * (1 - merge);
        const x = lerp(250 + j * 377, 627, merge);
        const y = 600 - pulse(t) * 14 * (1 - merge);
        const r = lerp(125, 165, merge) * enter;
        const colorIdx = (j + (started ? step : -1) + 3) % 3;
        const color = interpolateColors(
          m,
          [0, 1],
          [PALETTE[colorIdx], PALETTE[(colorIdx + 1) % 3]],
        );
        const finalColor = interpolateColors(merge, [0, 1], [color, C.yellow]);
        if (r <= 0.5) return null;
        // the merged circle hands over to <Question /> (only one of the three is kept)
        if (merge >= 1 && j !== 1) return null;
        if (t >= 11.7) return null;
        return (
          <path
            key={j}
            d={toD(radialPts(f, x, y, r, -Math.PI / 2, rot), true)}
            fill={finalColor}
            fillOpacity={1 - outline}
            stroke={finalColor}
            strokeWidth={lerp(0.01, 20, outline)}
            strokeLinejoin="round"
          />
        );
      })}
    </g>
  );
};

/** Circle outline → big "?" → flies into its place in the logo. */
const Question: React.FC<{ t: number }> = ({ t }) => {
  if (t < 11.7) return null;
  const morph = ramp(t, 11.7, 12.3, snap);
  const fly = ramp(t, 12.5, 13.2, inOut);
  const s = lerp(2.4, 1, fly);
  const cx = lerp(627, QUESTION.cx, fly);
  const cy = lerp(560, QUESTION.cy, fly);
  const q = transformPts(Q_PTS, s, cx - QUESTION.cx * s, cy - QUESTION.cy * s);
  const circle = radialPts(circleR, 627, 600, 165, -Math.PI / 2);
  const pts = lerpPts(circle, q, morph);
  const dotP = ramp(t, 12.15, 12.45, outBack);
  const dx = cx + (Q_DOT.x - QUESTION.cx) * s;
  const dy = cy + (Q_DOT.y - QUESTION.cy) * s;
  return (
    <g>
      <path
        d={toD(pts, morph < 0.02)}
        fill="none"
        stroke={C.yellow}
        strokeWidth={lerp(20, QUESTION.width, morph) * lerp(1.4, 1, fly)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={dx} cy={dy} r={Q_DOT.r * s * dotP} fill={C.yellow} />
    </g>
  );
};

/** A neon ring that breaks into arcs, each arc morphing into one stroke of the brain. */
const Brain: React.FC<{ t: number }> = ({ t }) => {
  if (t < DROP) return null;
  const ring = ramp(t, DROP, DROP + 0.35, outExpo);
  const neon = ramp(t, 12.7, 13.1) * (1 - ramp(t, 14.6, 15.3));
  const lights = ramp(t, 16.6, 17.4);
  const strokes = BRAIN_MORPH.map(({ s, k, a0, a1, pts }) => {
    const m = ramp(t, 13.0 + k * 0.07, 13.75 + k * 0.07, snap);
    const arc = arcPts(BRAIN_C[0], BRAIN_C[1], 330 - pulse(t) * 12 * (1 - m), a0, lerp(a0, a1, ring));
    const p = lerpPts(arc, pts, m);
    const final = s.color === "purple" ? C.purple : C.yellow;
    const color = interpolateColors(m, [0, 0.6, 1], [C.cream, C.cream, final]);
    return { d: toD(p), color, width: lerp(14, s.width, m), s, final };
  });
  return (
    <g>
      <g filter="url(#neon)" opacity={neon * 0.9}>
        {strokes.map((x, i) => (
          <path key={i} d={x.d} fill="none" stroke={x.color} strokeWidth={x.width * 1.6} strokeLinecap="round" />
        ))}
      </g>
      {strokes.map((x, i) => (
        <path
          key={i}
          d={x.d}
          fill="none"
          stroke={x.color}
          strokeWidth={x.width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {/* light comets running along the strokes once the logo is complete */}
      {lights > 0
        ? strokes
            .filter((x) => x.s.len > 120)
            .map((x, k) => {
              const raw = (((t - 16.6) / 4) * (x.s.len > 400 ? 1 : 2) + k * 0.37) % 1;
              const pos = k % 2 ? 1 - raw : raw;
              const seg = Math.min(0.35, 140 / x.s.len);
              const xx = -seg + pos * (1 + seg);
              return (
                <path
                  key={`c${k}`}
                  d={x.s.d}
                  fill="none"
                  stroke={x.s.color === "purple" ? C.purpleLight : C.yellowLight}
                  strokeWidth={x.s.width * 0.42}
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={`${seg} ${1 + 2 * seg}`}
                  strokeDashoffset={-xx}
                  filter="url(#glow)"
                  opacity={lights}
                />
              );
            })
        : null}
    </g>
  );
};

const Rays: React.FC<{ t: number }> = ({ t }) => {
  if (t < 14.1) return null;
  return (
    <g>
      {RAYS.map((s, k) => {
        const p = ramp(t, 14.3 + k * 0.08, 14.8 + k * 0.08, outBack);
        const tw = t > 16.6 ? 1 + Math.sin((t - 16.6) * Math.PI + k * 1.3) * 0.12 : 1;
        const dx = (s.cx - BRAIN_C[0]) * (1 - p) * 0.4;
        const dy = (s.cy - BRAIN_C[1]) * (1 - p) * 0.4;
        return (
          <path
            key={k}
            d={s.d}
            fill="none"
            stroke={C.yellow}
            strokeWidth={s.width}
            strokeLinecap="round"
            style={{
              transformOrigin: `${s.cx}px ${s.cy}px`,
              scale: String(p * tw),
              translate: `${-dx}px ${-dy}px`,
            }}
            opacity={p > 0.001 ? 1 : 0}
          />
        );
      })}
    </g>
  );
};

/** Wordmark rises out of a baseline mask, flashing purple before settling on its colour. */
const Wordmark: React.FC<{ t: number }> = ({ t }) => {
  if (t < 14.7) return null;
  return (
    <g clipPath="url(#lettersClip)">
      {LETTERS.map((l, k) => {
        const start = 14.73 + k * 0.108;
        const p = ramp(t, start, start + 0.55, Easing.bezier(0.2, 1.25, 0.4, 1));
        const final = l.color === "cream" ? C.cream : C.yellow;
        const color = interpolateColors(t, [start + 0.3, start + 0.6], [C.purple, final]);
        const wave = t > 16.6 ? Math.sin((t - 16.6) * 1.6 - k * 0.6) * 4 : 0;
        return (
          <path
            key={k}
            d={l.d}
            fill={color}
            fillRule="evenodd"
            style={{ translate: `0px ${(1 - p) * 260 + wave}px` }}
          />
        );
      })}
    </g>
  );
};

const PodcastLabel: React.FC<{ t: number }> = ({ t }) => {
  const p = ramp(t, 16.03, 16.7, outExpo);
  if (p <= 0) return null;
  const y = LTY + 1085 * LS;
  return (
    <div
      style={{
        position: "absolute",
        top: y,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 28,
        color: C.cream,
        opacity: p,
      }}
    >
      <div style={{ height: 3, width: 160 * p, backgroundColor: C.purple, borderRadius: 2 }} />
      <div
        style={{
          fontSize: 34,
          fontWeight: 600,
          letterSpacing: `${0.2 + 0.4 * p}em`,
          translate: `0px ${(1 - p) * 20}px`,
        }}
      >
        PODCAST
      </div>
      <div style={{ height: 3, width: 160 * p, backgroundColor: C.purple, borderRadius: 2 }} />
    </div>
  );
};

/** On the music drop: a white flash and two shockwave rings blow out from the brain. */
const DropImpact: React.FC<{ t: number }> = ({ t }) => {
  if (t < DROP - 0.05 || t > DROP + 1.2) return null;
  const flash = interpolate(t, [DROP - 0.03, DROP + 0.03, DROP + 0.35], [0, 0.55, 0], clamp);
  const bx = LTX + BRAIN_C[0] * LS;
  const by = LTY + BRAIN_C[1] * LS;
  return (
    <g>
      <rect width={W} height={H} fill={C.purpleLight} opacity={flash} />
      {[0, 0.12].map((d, k) => {
        const p = ramp(t, DROP + d, DROP + d + 0.9, outExpo);
        return (
          <circle
            key={k}
            cx={bx}
            cy={by}
            r={lerp(250, 1250, p)}
            fill="none"
            stroke={k ? C.yellow : C.purple}
            strokeWidth={lerp(26, 2, p)}
            opacity={(1 - p) * (p > 0 ? 1 : 0)}
          />
        );
      })}
    </g>
  );
};
