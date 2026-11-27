import { getLength, getPointAtLength } from "@remotion/paths";

export type Pt = [number, number];

/** Number of points every morphable shape is sampled to. */
export const N = 160;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const lerpPts = (a: Pt[], b: Pt[], t: number): Pt[] =>
  a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)]);

export const toD = (pts: Pt[], closed = false) =>
  "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L") + (closed ? "Z" : "");

/** Resample any SVG path into N evenly spaced points (lets unrelated shapes morph). */
export const samplePath = (d: string, n = N): Pt[] => {
  const len = getLength(d);
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    // stay just inside the path: sampling exactly at `len` can fall off the end
    const p = getPointAtLength(d, Math.min(len - 0.01, (len * i) / (n - 1)));
    out.push(p ? [p.x, p.y] : out[out.length - 1] ?? [0, 0]);
  }
  return out;
};

export const transformPts = (pts: Pt[], s: number, tx: number, ty: number): Pt[] =>
  pts.map((p) => [p[0] * s + tx, p[1] * s + ty]);

// ---------- Radial shapes ----------
// All radial shapes share the same angle parametrisation, so morphing between them is a
// per-angle lerp of the radius: circle ↔ square ↔ triangle ↔ speech bubble.

export type Radial = (theta: number) => number;

export const circleR: Radial = () => 1;

export const squareR: Radial = (th) => {
  const c = Math.abs(Math.cos(th));
  const s = Math.abs(Math.sin(th));
  return 0.86 / Math.max(c, s);
};

export const triangleR: Radial = (th) => {
  // equilateral triangle pointing up (y axis points down); edge normals at 90°, 210°, 330°
  const normals = [Math.PI / 2, (7 * Math.PI) / 6, (11 * Math.PI) / 6];
  const m = Math.max(...normals.map((n) => Math.cos(th - n)));
  return 0.62 / m;
};

export const bubbleR: Radial = (th) => {
  // circle with a pointy tail down-left
  const tailAt = (2 * Math.PI) / 3; // 120°: down-left in screen coordinates
  let d = Math.abs(((th - tailAt + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  d = Math.max(0, 1 - d / 0.32);
  return 1 + 0.55 * Math.pow(d, 1.6);
};

/** Sample a radial shape. Starts at `start` angle and goes clockwise (screen space). */
export const radialPts = (
  f: Radial,
  cx: number,
  cy: number,
  r: number,
  start = -Math.PI / 2,
  rot = 0,
  n = N,
): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const th = start + (Math.PI * 2 * i) / (n - 1);
    const rr = r * f(th - rot);
    return [cx + rr * Math.cos(th), cy + rr * Math.sin(th)] as Pt;
  });

export const mixRadial =
  (a: Radial, b: Radial, t: number): Radial =>
  (th) =>
    lerp(a(th), b(th), t);

/** Arc of a circle sampled to N points. */
export const arcPts = (cx: number, cy: number, r: number, a0: number, a1: number, n = N): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = lerp(a0, a1, i / (n - 1));
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt;
  });
