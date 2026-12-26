import React from "react";
import { random } from "remotion";
import { sheetQuad } from "../Sheet";
import { TOP_SHEET_DX } from "../Worker";
import {
  BREAK_T, RETURN_T, REFORM_T, SHEETS, SHEET_T, SHEET_W, STACK_TOP_FACE, V,
  add, lerp, poseAt, rot, smooth, stackFrame,
} from "../walk";
import { CYAN, CYAN_HI } from "./effects";

// The slipped sheet shatters at BREAK_T into particles sampled on its surface.
// They drift (keeping the sheet's momentum + an outward burst), then each one
// streams back to *its own* spot on the top of the stack, which is moving with
// the worker, and lands by REFORM_T. Everything is closed-form in t.

const N = 180;
const bilinear = (q: { a: V; b: V; c: V; d: V }, u: number, v: number): V => {
  const l = { x: lerp(q.a.x, q.d.x, v), y: lerp(q.a.y, q.d.y, v) };
  const r = { x: lerp(q.b.x, q.c.x, v), y: lerp(q.b.y, q.c.y, v) };
  return { x: lerp(l.x, r.x, u), y: lerp(l.y, r.y, u) };
};

const qBreak = sheetQuad(BREAK_T);
const qAfter = sheetQuad(BREAK_T + 0.001);
const centre = bilinear(qBreak, 0.5, 0.5);
const vel = (() => {
  const c2 = bilinear(qAfter, 0.5, 0.5);
  return { x: (c2.x - centre.x) / 0.001, y: (c2.y - centre.y) / 0.001 };
})();

const P = Array.from({ length: N }, (_, i) => {
  const u = random(`pu-${i}`);
  const v = random(`pv-${i}`);
  const start = bilinear(qBreak, u, v);
  const out = { x: start.x - centre.x, y: start.y - centre.y };
  const len = Math.hypot(out.x, out.y) || 1;
  const burst = 180 + 320 * random(`pb-${i}`);
  return {
    u, v, start,
    dir: { x: (out.x / len) * 0.8 + (random(`pdx-${i}`) - 0.5), y: (out.y / len) * 0.8 + (random(`pdy-${i}`) - 0.5) },
    burst,
    delay: 0.36 * random(`pd-${i}`),
    dur: 0.45 + 0.09 * random(`pt-${i}`),
    arc: (random(`pa-${i}`) - 0.5) * 220,
    phase: random(`pp-${i}`) * Math.PI * 2,
    size: 1.6 + 2.6 * random(`ps-${i}`),
    hot: random(`ph-${i}`) > 0.8,
  };
});

const target = (t: number, u: number, v: number): V => {
  const { origin, angle } = stackFrame(poseAt(t));
  const local = {
    x: TOP_SHEET_DX + (u - 0.5) * SHEET_W - 6 * v,
    y: -SHEETS * SHEET_T - STACK_TOP_FACE * v + 4,
  };
  return add(origin, rot(local, angle));
};

const posAt = (p: (typeof P)[number], t: number) => {
  const s = t - BREAK_T;
  const drift = {
    x: p.start.x + (vel.x * (1 - Math.exp(-3 * s))) / 3 + (p.dir.x * p.burst * (1 - Math.exp(-4 * s))) / 4
      + 10 * s * Math.sin(p.phase + 5 * s),
    y: p.start.y + (vel.y * (1 - Math.exp(-3 * s))) / 3 + (p.dir.y * p.burst * (1 - Math.exp(-4 * s))) / 4
      - 30 * s + 10 * s * Math.cos(p.phase + 4 * s),
  };
  const w = smooth((t - RETURN_T - p.delay) / p.dur);
  if (w <= 0) return { pos: drift, w };
  const tg = target(t, p.u, p.v);
  const d = { x: tg.x - drift.x, y: tg.y - drift.y };
  const len = Math.hypot(d.x, d.y) || 1;
  const bend = p.arc * Math.sin(Math.PI * w); // curved, swirling approach
  return {
    pos: {
      x: lerp(drift.x, tg.x, w) + (-d.y / len) * bend,
      y: lerp(drift.y, tg.y, w) + (d.x / len) * bend,
    },
    w,
  };
};

/** Mean return progress, 0..1 (drives the "RECONSTRUCTING n%" label). */
export const reformProgress = (t: number) =>
  P.reduce((acc, p) => acc + smooth((t - RETURN_T - p.delay) / p.dur), 0) / N;

export const SheetParticles: React.FC<{ t: number }> = ({ t }) => {
  if (t < BREAK_T || t > REFORM_T + 0.3) return null;
  const s = t - BREAK_T;
  const settled = 1 - smooth((t - (REFORM_T - 0.15)) / 0.3); // fade as the sheet re-appears
  return (
    <g>
      {/* shatter flash */}
      {s < 0.35 && (
        <g opacity={1 - s / 0.35}>
          <circle cx={centre.x} cy={centre.y} r={30 + 260 * s} fill="none" stroke={CYAN_HI} strokeWidth={4} />
          <circle cx={centre.x} cy={centre.y} r={60 * (1 - s / 0.35) + 10} fill={CYAN_HI} opacity={0.6} />
        </g>
      )}
      {P.map((p, i) => {
        const a = posAt(p, t);
        const b = posAt(p, t - 1 / 60);
        const alpha = (0.55 + 0.45 * Math.abs(Math.sin(p.phase + t * 13))) * settled;
        return (
          <line key={i} x1={b.pos.x} y1={b.pos.y} x2={a.pos.x} y2={a.pos.y}
            stroke={p.hot ? "#ffffff" : i % 3 ? CYAN : CYAN_HI} strokeWidth={p.size} strokeLinecap="round"
            opacity={alpha} />
        );
      })}
    </g>
  );
};
