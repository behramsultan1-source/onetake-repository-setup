import React from "react";
import { random } from "remotion";
import { FLUSH_T } from "./timeline";

export type PType = "rust" | "sand" | "scale" | "debris" | "tiny";
export type FilterKind = "mesh" | "self" | "mag" | "sand" | "none";

export const PY = 880; // pipe centre line
export const IN = 82; // inner half height
export const FX = 560; // filter position
export const X0 = -60;
export const V = 360; // px/s water speed

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export type P = { i: number; type: PType; r: number; s: number; yo: number; rot0: number; rotV: number; pts: string };

const SIZE: Record<PType, [number, number]> = { rust: [8, 13], sand: [5, 7], scale: [6, 10], debris: [13, 19], tiny: [2, 3.5] };
export const PCOL: Record<PType, [string, string]> = {
  rust: ["#c0562b", "#6e2a12"], sand: ["#ebc768", "#9e7a26"], scale: ["#f4f3ea", "#98a2ab"],
  debris: ["#737985", "#33363d"], tiny: ["#d6efff", "#d6efff"],
};

export function makeParticles(seed: string, n: number, t0: number, t1: number, mix: [PType, number][]): P[] {
  const tot = mix.reduce((a, [, w]) => a + w, 0);
  return Array.from({ length: n }, (_, i) => {
    let u = random(`${seed}-type-${i}`) * tot;
    let type: PType = mix[0][0];
    for (const [ty, w] of mix) { if (u < w) { type = ty; break; } u -= w; }
    const [a, b] = SIZE[type];
    const r = lerp(a, b, random(`${seed}-r-${i}`));
    const k = 5 + Math.floor(random(`${seed}-k-${i}`) * 3);
    const pts = Array.from({ length: k }, (_, j) => {
      const an = (j / k) * Math.PI * 2;
      const rr = r * (0.65 + 0.35 * random(`${seed}-p-${i}-${j}`));
      return `${(Math.cos(an) * rr).toFixed(1)},${(Math.sin(an) * rr).toFixed(1)}`;
    }).join(" ");
    return {
      i, type, r, pts,
      s: t0 + ((i + random(`${seed}-s-${i}`)) * (t1 - t0)) / n,
      yo: (random(`${seed}-y-${i}`) - 0.5) * 2 * (IN - r - 6),
      rot0: random(`${seed}-a-${i}`) * 360,
      rotV: (random(`${seed}-v-${i}`) - 0.5) * 400,
    };
  });
}

export const ParticleShape: React.FC<{ type: PType; r: number; pts: string; x: number; y: number; rot: number; op?: number }> = ({ type, r, pts, x, y, rot, op = 1 }) => {
  const [fill, stroke] = PCOL[type];
  const tr = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`;
  if (type === "sand" || type === "tiny")
    return <circle transform={tr} r={r} fill={fill} stroke={stroke} strokeWidth={type === "tiny" ? 0 : 2} opacity={op * (type === "tiny" ? 0.6 : 1)} />;
  if (type === "scale")
    return <rect transform={tr} x={-r} y={-r * 0.45} width={2 * r} height={r * 0.9} rx={2} fill={fill} stroke={stroke} strokeWidth={2} opacity={op} />;
  return <polygon transform={tr} points={pts} fill={fill} stroke={stroke} strokeWidth={2.5} strokeLinejoin="round" opacity={op} />;
};

export const CATCH: Record<FilterKind, PType[]> = {
  mesh: ["debris", "rust", "sand"],
  self: ["debris", "rust", "sand", "scale"],
  mag: ["rust"],
  sand: ["sand", "debris"],
  none: [],
};

export type Pos = { x: number; y: number; rot: number; op: number } | null;

/** Closed-form position of every particle for a given filter. */
export function place(kind: FilterKind, p: P, k: number, t: number): Pos {
  const free = (tt: number) => ({ x: X0 + V * (tt - p.s), y: PY + p.yo + Math.sin(tt * 4 + p.i) * 5 });
  const rot = p.rot0 + p.rotV * (t - p.s);
  const f = free(t);
  if (t < p.s) return null;
  if (!CATCH[kind].includes(p.type)) return { ...f, rot, op: 1 };

  if (kind === "mesh" || kind === "self") {
    const stopX = FX - 16 - p.r;
    const ta = p.s + (stopX - X0) / V;
    if (t < ta) return { ...f, rot, op: 1 };
    const tau = t - ta;
    const fa = free(ta);
    if (kind === "mesh") {
      const depth = Math.floor(k / 7) * 15;
      const slotY = PY - IN + 14 + ((k * 37) % (2 * IN - 28));
      return { x: stopX - depth * ease(tau * 3), y: lerp(fa.y, slotY, ease(tau * 2.5)), rot: p.rot0 + p.rotV * (ta - p.s), op: 1 };
    }
    // self-cleaning: swirl down into the sump, flushed out when the valve opens
    const rest = { x: FX - 112 + ((k * 53) % 96), y: PY + 318 - Math.floor(k / 6) * 15 };
    const q = ease(tau / 0.9);
    let x = lerp(fa.x, rest.x, q) + Math.sin(tau * 9) * 14 * (1 - q);
    let y = lerp(fa.y, rest.y, q * q);
    let op = 1;
    if (t > FLUSH_T && ta < FLUSH_T + 0.15) {
      const g = (t - FLUSH_T) / 0.9;
      x = lerp(x, FX - 64, ease(g * 2));
      y = y + g * g * 520;
      op = 1 - clamp((g - 0.45) * 2.2);
      if (op <= 0) return null;
    }
    return { x, y, rot: rot * (1 - q) + (p.rot0 + p.rotV * 0.6) * q, op };
  }
  if (kind === "mag") {
    const startX = FX - 280;
    const ta = p.s + (startX - X0) / V;
    if (t < ta) return { ...f, rot, op: 1 };
    const side = k % 2 ? 1 : -1;
    const stick = { x: FX + side * (22 + p.r * 0.8), y: PY - 62 + ((k * 29) % 78) };
    const q = clamp((t - ta) / 0.62);
    const qq = q * q * q;
    const fa = free(Math.min(t, ta + 0.62));
    return { x: lerp(fa.x, stick.x, qq), y: lerp(fa.y, stick.y, qq), rot: q < 1 ? rot : p.rot0 + p.rotV * (ta + 0.62 - p.s), op: 1 };
  }
  if (kind === "sand") {
    const startX = FX - 118;
    const ta = p.s + (startX - X0) / V;
    if (t < ta) return { ...f, rot, op: 1 };
    const fa = free(ta);
    const target = { x: FX - 98 + ((k * 41) % 190), y: PY + 322 - Math.floor(k / 10) * 11 - p.r };
    const G = 1400;
    const T = Math.sqrt((2 * (target.y - fa.y)) / G);
    const tau = Math.min(t - ta, T);
    return { x: lerp(fa.x, target.x, tau / T), y: fa.y + 0.5 * G * tau * tau, rot: p.rot0 + p.rotV * (ta + tau - p.s) * 0.5, op: 1 };
  }
  return { ...f, rot, op: 1 };
}

/** A pipe with one filter on it, dirty water in, clean water out. */
export const FilterPipe: React.FC<{ kind: FilterKind; t: number; seed: string; mix: [PType, number][]; n?: number }> = ({ kind, t, seed, mix, n = 70 }) => {
  const ps = React.useMemo(() => makeParticles(seed, n, -1.3, 5.2, mix), [seed, n, mix]);
  const caughtIdx = new Map<number, number>();
  let c = 0;
  for (const p of ps) if (CATCH[kind].includes(p.type)) caughtIdx.set(p.i, c++);

  const flushOpen = kind === "self" ? ease((t - (FLUSH_T - 0.3)) / 0.3) * (1 - ease((t - (FLUSH_T + 1.2)) / 0.3)) : 0;
  const hasSump = kind === "self" || kind === "sand";
  const clipId = `pipeClip-${seed}`;

  return (
    <g>
      <defs>
        <linearGradient id={`water-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3d9be9" />
          <stop offset="1" stopColor="#1b5fa8" />
        </linearGradient>
        <linearGradient id={`metal-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9aa8ba" />
          <stop offset="0.35" stopColor="#d7dfe8" />
          <stop offset="1" stopColor="#56637a" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x={-100} y={PY - IN} width={1300} height={2 * IN} />
          {hasSump && <path d={`M ${FX - 130} ${PY + IN - 2} H ${FX + (kind === "sand" ? 130 : 20)} V ${PY + 340} H ${FX - 130} Z`} />}
          {kind === "self" && <rect x={FX - 84} y={PY + 330} width={40} height={400} />}
          {kind === "mag" && <rect x={FX - 70} y={PY - IN - 50} width={140} height={60} />}
        </clipPath>
      </defs>

      {/* housings behind the water */}
      {hasSump && (
        <path d={`M ${FX - 150} ${PY + 60} H ${FX + (kind === "sand" ? 150 : 40)} V ${PY + 345} Q ${FX + (kind === "sand" ? 150 : 40)} ${PY + 362} ${FX + (kind === "sand" ? 130 : 20)} ${PY + 362} H ${FX - 130} Q ${FX - 150} ${PY + 362} ${FX - 150} ${PY + 345} Z`}
          fill={`url(#metal-${seed})`} stroke="#1d2b44" strokeWidth={7} />
      )}
      {kind === "mag" && <rect x={FX - 80} y={PY - IN - 70} width={160} height={70} rx={14} fill={`url(#metal-${seed})`} stroke="#1d2b44" strokeWidth={7} />}
      {kind === "self" && (
        <g>
          <rect x={FX - 92} y={PY + 355} width={56} height={60} fill="#5d6b7e" stroke="#1d2b44" strokeWidth={6} />
          <g transform={`translate(${FX - 64} ${PY + 385}) rotate(${flushOpen * 90})`}>
            <rect x={-70} y={-11} width={140} height={22} rx={11} fill="#e8453c" stroke="#1d2b44" strokeWidth={5} />
          </g>
          {flushOpen > 0.05 && (
            <path d={`M ${FX - 84} ${PY + 415} q 10 ${180 * flushOpen} -6 ${300 * flushOpen} h 44 q -10 ${-120 * flushOpen} 6 ${-300 * flushOpen} Z`}
              fill="#7d6a4c" opacity={0.8 * flushOpen} />
          )}
        </g>
      )}

      {/* pipe */}
      <rect x={-20} y={PY - IN - 22} width={1120} height={2 * IN + 44} fill={`url(#metal-${seed})`} stroke="#1d2b44" strokeWidth={7} />
      <g clipPath={`url(#${clipId})`}>
        <rect x={-100} y={PY - IN - 60} width={1300} height={600} fill={`url(#water-${seed})`} />
        {kind !== "none" && <rect x={-100} y={PY - IN - 60} width={FX + 100} height={600} fill="#8a6a3a" opacity={0.45} />}
        {kind !== "none" && <rect x={FX} y={PY - IN} width={600} height={2 * IN} fill="#9ee6ff" opacity={0.18} />}
        {/* flow chevrons */}
        {Array.from({ length: 9 }, (_, i) => {
          const x = ((i * 140 + t * V * 0.8) % 1260) - 100;
          return <path key={i} d={`M ${x} ${PY - 30} l 26 30 l -26 30`} stroke="#fff" strokeWidth={6} fill="none" opacity={0.16} strokeLinecap="round" />;
        })}
        {ps.map((p) => {
          const pos = place(kind, p, caughtIdx.get(p.i) ?? 0, t);
          if (!pos) return null;
          return <ParticleShape key={p.i} type={p.type} r={p.r} pts={p.pts} x={pos.x} y={pos.y} rot={pos.rot} op={pos.op} />;
        })}
      </g>
      {/* pipe highlights */}
      <rect x={-20} y={PY - IN - 22} width={1120} height={14} fill="#fff" opacity={0.25} />

      {/* filter elements in front */}
      {(kind === "mesh" || kind === "self") && (
        <g>
          <rect x={FX - 44} y={PY - IN - 40} width={88} height={2 * IN + 80} rx={18} fill="none" stroke="#1d2b44" strokeWidth={8} />
          <rect x={FX - 44} y={PY - IN - 40} width={88} height={2 * IN + 80} rx={18} fill="#cfe8ff" opacity={0.12} />
          {Array.from({ length: 4 }, (_, i) => <line key={i} x1={FX - 9 + i * 6} y1={PY - IN} x2={FX - 9 + i * 6} y2={PY + IN} stroke="#e6eef6" strokeWidth={2.5} />)}
          {Array.from({ length: 15 }, (_, i) => <line key={`h${i}`} x1={FX - 12} y1={PY - IN + 6 + i * 11} x2={FX + 12} y2={PY - IN + 6 + i * 11} stroke="#e6eef6" strokeWidth={2} />)}
        </g>
      )}
      {kind === "mag" && (
        <g>
          {[0, 1, 2].map((i) => {
            const ph = (t * 0.8 + i / 3) % 1;
            return <ellipse key={i} cx={FX} cy={PY - 20} rx={40 + ph * 220} ry={30 + ph * 110} fill="none" stroke="#ff5a6a" strokeWidth={4} opacity={(1 - ph) * 0.55} strokeDasharray="14 12" />;
          })}
          <rect x={FX - 20} y={PY - IN - 50} width={40} height={130} rx={18} fill="#c7ced8" stroke="#1d2b44" strokeWidth={6} />
          <rect x={FX - 20} y={PY + 10} width={40} height={70} rx={18} fill="#e8453c" stroke="#1d2b44" strokeWidth={6} />
          <text x={FX} y={PY + 58} textAnchor="middle" fontFamily="'DejaVu Sans',sans-serif" fontWeight={800} fontSize={28} fill="#fff">N</text>
        </g>
      )}
      {kind === "sand" && (
        <g>
          {/* cyclone swirl hint */}
          {[0, 1].map((i) => (
            <path key={i} d={`M ${FX - 100} ${PY + 140 + i * 70} q 100 ${-30} 200 0`} stroke="#fff" strokeWidth={5} fill="none" opacity={0.18}
              strokeDasharray="20 16" strokeDashoffset={-t * 80 * (i ? -1 : 1)} />
          ))}
        </g>
      )}
    </g>
  );
};
