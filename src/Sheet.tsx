import React from "react";
import {
  SHEETS, SHEET_T, SHEET_W, SLIP_T, SPEED, STACK_TOP_FACE, V,
  add, lerp, poseAt, rot, scale, stackFrame,
} from "./walk";
import { TOP_SHEET_DX } from "./Worker";

// The pose of the top sheet at the instant it slips: taken from the carried stack
// so the hand-off from "part of the stack" to "free sheet" is seamless.
const start = (() => {
  const { origin, angle } = stackFrame(poseAt(SLIP_T));
  return {
    base: add(origin, rot({ x: TOP_SHEET_DX, y: -(SHEETS - 1) * SHEET_T }, angle)),
    angle,
  };
})();

const DEPTH = 56; // half the paper's width into the screen
const BETA0 = Math.asin(STACK_TOP_FACE / 2 / DEPTH);
const OMEGA = 2 * Math.PI * 0.85; // flutter frequency
const DRAG = 4.5; // 1/s: how quickly air robs the sheet of the walking speed

/** Closed-form flight: drag-limited drift + falling-leaf sway. Pure function of t. */
export const sheetAt = (t: number) => {
  const tau = Math.max(0, t - SLIP_T);
  const g = 1 - Math.exp(-2 * tau); // flutter builds up as it leaves the stack
  const x =
    start.base.x +
    (SPEED * (1 - Math.exp(-DRAG * tau))) / DRAG +
    70 * g * Math.sin(OMEGA * tau);
  const y =
    start.base.y -
    46 * (1 - Math.exp(-5 * tau)) + // air catches it and lifts it off the stack
    250 * (tau - (1 - Math.exp(-2 * tau)) / 2) - // settles to a slow terminal fall
    (18 * g * (1 - Math.cos(2 * OMEGA * tau))) / 2; // rises at each swing end
  const angle =
    start.angle - 16 * (1 - Math.exp(-6 * tau)) - 26 * g * Math.cos(OMEGA * tau);
  const beta = BETA0 + 1.2 * g + 1.4 * g * Math.sin(0.55 * OMEGA * tau);
  return { base: { x, y }, angle, beta };
};

/** Screen-plane quad of the flying sheet: a,b = edge nearest the stack, c,d = far edge. */
export const sheetQuad = (t: number) => {
  const { base, angle, beta } = sheetAt(t);
  const u = rot({ x: 1, y: 0 }, angle);
  const n = rot({ x: 0, y: -1 }, angle);
  const face = DEPTH * Math.sin(beta) * 2;
  const e = add(scale(n, face), scale(u, -face * 0.25));
  const a = add(base, scale(u, -SHEET_W / 2));
  const b = add(base, scale(u, SHEET_W / 2));
  return { a, b, c: add(b, e), d: add(a, e), face };
};

export const FlyingSheet: React.FC<{ t: number; until?: number }> = ({ t, until = Infinity }) => {
  if (t < SLIP_T || t >= until) return null;
  const { a, b, c, d, face } = sheetQuad(t);
  const top = face >= 0;
  const P = (p: V) => `${p.x},${p.y}`;
  const along = (k: number, m: number) => {
    const l = { x: lerp(a.x, d.x, m), y: lerp(a.y, d.y, m) };
    const r = { x: lerp(b.x, c.x, m), y: lerp(b.y, c.y, m) };
    return { x: lerp(l.x, r.x, k), y: lerp(l.y, r.y, k) };
  };
  return (
    <g>
      <polygon points={[a, b, c, d].map(P).join(" ")}
        fill={top ? "#fdfcf8" : "#e4e1d8"} stroke="#cfcabd" strokeWidth={1} />
      {top &&
        [0.18, 0.3, 0.42, 0.54, 0.66, 0.78].map((m, i) => {
          const p0 = along(0.12, m);
          const p1 = along(i === 0 ? 0.5 : 0.88 - (i % 3) * 0.12, m);
          return (
            <line key={m} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y}
              stroke={i === 0 ? "#5b6a80" : "#a3abb7"} strokeWidth={i === 0 ? 2.2 : 1.2}
              opacity={Math.min(1, Math.abs(face) / 18)} />
          );
        })}
    </g>
  );
};
