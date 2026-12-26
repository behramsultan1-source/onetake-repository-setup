import React from "react";
import { random } from "remotion";
import { CATCH, FX, FilterKind, IN, P, PType, PY, V, makeParticles, place } from "../Pipe";
import { FLUSH_T } from "../timeline";
import { clamp, ease } from "./defs";

/** One particle, shaded as a small lit solid, with a faint motion streak while it travels. */
export const RealParticle: React.FC<{ p: P; x: number; y: number; rot: number; op?: number; moving?: boolean; scale?: number }> = ({ p, x, y, rot, op = 1, moving = false, scale = 1 }) => {
  const r = p.r * scale;
  const fill = `url(#pg-${p.type})`;
  const tr = `translate(${x.toFixed(1)} ${y.toFixed(1)})`;
  const body =
    p.type === "sand" || p.type === "tiny" ? <circle r={r} fill={fill} />
      : p.type === "scale" ? <rect transform={`rotate(${rot.toFixed(1)})`} x={-r} y={-r * 0.4} width={2 * r} height={r * 0.8} rx={2} fill={fill} />
        : <polygon transform={`rotate(${rot.toFixed(1)}) scale(${scale})`} points={p.pts} fill={fill} />;
  return (
    <g transform={tr} opacity={op * (p.type === "tiny" ? 0.55 : 1)}>
      {moving && p.type !== "tiny" && <ellipse cx={-r * 2.2} cy={0} rx={r * 2.4} ry={r * 0.55} fill={p.type === "rust" ? "#7a2e10" : "#fff"} opacity={0.12} />}
      <ellipse cx={r * 0.25} cy={r * 0.7} rx={r} ry={r * 0.35} fill="#000" opacity={0.18} />
      {body}
    </g>
  );
};

/** Chrome/brass union ring around the tube at x. */
const Coupling: React.FC<{ x: number; w?: number; mat?: string; ext?: number }> = ({ x, w = 54, mat = "chrome", ext = 26 }) => (
  <g>
    <rect x={x - w / 2} y={PY - IN - 14 - ext} width={w} height={2 * IN + 28 + 2 * ext} rx={8} fill={`url(#${mat}H)`} />
    <rect x={x - w / 2} y={PY - IN - 14 - ext} width={w} height={2 * IN + 28 + 2 * ext} rx={8} fill="url(#chromeV)" opacity={0.25} />
    {[-1, 1].map((s) => (
      <g key={s}>
        <rect x={x - w / 2 - 6} y={s < 0 ? PY - IN - 14 - ext - 4 : PY + IN + 14 + ext - 10} width={w + 12} height={14} rx={5} fill={`url(#${mat}H)`} />
        {[-14, 14].map((dx) => <circle key={dx} cx={x + dx} cy={s < 0 ? PY - IN - 14 - ext + 18 : PY + IN + 14 + ext - 18} r={6} fill="url(#steelR)" />)}
      </g>
    ))}
  </g>
);

const Bowl: React.FC<{ path: string }> = ({ path }) => (
  <g>
    <path d={path} fill="url(#glassV)" />
    <path d={path} fill="none" stroke="#e8f6ff" strokeOpacity={0.55} strokeWidth={4} />
  </g>
);

export const RealFilterPipe: React.FC<{ kind: FilterKind; t: number; seed: string; mix: [PType, number][]; n?: number }> = ({ kind, t, seed, mix, n = 70 }) => {
  const ps = React.useMemo(() => makeParticles(seed, Math.round(n * 1.3), -1.3, 7.0, mix), [seed, n, mix]);
  const caughtIdx = new Map<number, number>();
  let c = 0;
  for (const p of ps) if (CATCH[kind].includes(p.type)) caughtIdx.set(p.i, c++);
  const flushOpen = kind === "self" ? ease((t - (FLUSH_T - 0.3)) / 0.3) * (1 - ease((t - (FLUSH_T + 1.2)) / 0.3)) : 0;
  const sumpR = kind === "sand" ? 130 : 20;
  const bowlPath = `M ${FX - 140} ${PY + IN + 4} H ${FX + sumpR + 10} V ${PY + 330} Q ${FX + sumpR + 10} ${PY + 352} ${FX + sumpR - 12} ${PY + 352} H ${FX - 118} Q ${FX - 140} ${PY + 352} ${FX - 140} ${PY + 330} Z`;
  const hasSump = kind === "self" || kind === "sand";
  const clipId = `rp-${seed}`;
  const bubbles = React.useMemo(() => Array.from({ length: 26 }, (_, i) => ({
    s: random(`${seed}-bs-${i}`) * 6 - 1.5, y: (random(`${seed}-by-${i}`) - 0.5) * 2 * (IN - 12), r: 2.5 + random(`${seed}-br-${i}`) * 6,
  })), [seed]);

  return (
    <g>
      {/* contact shadow of the whole assembly on the wall */}
      <rect x={-40} y={PY - IN + 40} width={1160} height={2 * IN + 30} fill="#000" opacity={0.45} filter="url(#blur24)" />
      {hasSump && <path d={bowlPath} transform="translate(20 40)" fill="#000" opacity={0.4} filter="url(#blur14)" />}

      <clipPath id={clipId}>
        <rect x={-100} y={PY - IN} width={1300} height={2 * IN} />
        {hasSump && <path d={bowlPath} />}
        {kind === "self" && <rect x={FX - 84} y={PY + 330} width={40} height={420} />}
      </clipPath>

      {/* water + contents */}
      <g clipPath={`url(#${clipId})`}>
        <rect x={-100} y={PY - IN - 60} width={1300} height={700} fill="url(#waterG)" />
        <rect x={-100} y={PY - IN - 60} width={FX + 100} height={700} fill="#7a5a2e" opacity={0.42} />
        <rect x={FX} y={PY - IN} width={600} height={2 * IN} fill="#a8f0ff" opacity={0.14} />
        {/* caustics */}
        {Array.from({ length: 6 }, (_, i) => {
          const yy = PY - IN + 18 + i * 27;
          const ph = t * (2.2 + i * 0.3) + i * 1.7;
          const d = Array.from({ length: 28 }, (_, j) => {
            const x = -40 + j * 44;
            return `${j ? "L" : "M"} ${x} ${(yy + Math.sin(x * 0.018 - ph) * 7 + Math.sin(x * 0.041 + ph * 0.7) * 4).toFixed(1)}`;
          }).join(" ");
          return <path key={i} d={d} stroke="#e8fbff" strokeWidth={2.5 + (i % 2) * 2} fill="none" opacity={0.1 + (i % 3) * 0.04} />;
        })}
        {/* bubbles */}
        {bubbles.map((b, i) => {
          const x = -60 + (V * 1.15) * (((t - b.s) % 3.4 + 3.4) % 3.4);
          const y = PY + b.y - ((t * 9 + i * 3) % 18) + Math.sin(t * 5 + i) * 3;
          return <circle key={i} cx={x} cy={y} r={b.r} fill="url(#bubbleG)" />;
        })}
        {ps.map((p) => {
          const pos = place(kind, p, caughtIdx.get(p.i) ?? 0, t);
          if (!pos) return null;
          const caught = CATCH[kind].includes(p.type);
          const freeX = -60 + V * (t - p.s);
          const moving = !caught || Math.abs(pos.x - freeX) < 1;
          return <RealParticle key={p.i} p={p} x={pos.x} y={pos.y} rot={pos.rot} op={pos.op} moving={moving} />;
        })}
        {/* flush jet */}
        {flushOpen > 0.05 && (
          <path d={`M ${FX - 84} ${PY + 420} q 12 ${200 * flushOpen} -8 ${330 * flushOpen} h 48 q -12 ${-130 * flushOpen} 8 ${-330 * flushOpen} Z`} fill="#8c7350" opacity={0.85 * flushOpen} />
        )}
      </g>

      {/* glass tube walls + reflections */}
      <rect x={-20} y={PY - IN - 14} width={1120} height={2 * IN + 28} fill="url(#glassH)" />
      <rect x={-20} y={PY - IN - 14} width={1120} height={14} fill="#d6f0ff" opacity={0.22} />
      <rect x={-20} y={PY + IN} width={1120} height={14} fill="#d6f0ff" opacity={0.22} />
      <line x1={-20} x2={1100} y1={PY - IN - 14} y2={PY - IN - 14} stroke="#fff" strokeOpacity={0.6} strokeWidth={2} />
      <line x1={-20} x2={1100} y1={PY + IN + 14} y2={PY + IN + 14} stroke="#0a1a2c" strokeOpacity={0.6} strokeWidth={2} />
      {/* moving light sweep along the glass */}
      {(() => {
        const ph = (t / 2.6) % 1;
        const x = -300 + ph * 1700;
        return <rect x={x} y={PY - IN - 14} width={160} height={2 * IN + 28} fill="url(#sweep)" opacity={0.35} transform={`skewX(-25)`} style={{ transformOrigin: `${x}px ${PY}px` }} />;
      })()}
      {hasSump && <Bowl path={bowlPath} />}

      {/* end couplings */}
      <Coupling x={40} />
      <Coupling x={1050} />

      {/* the filter hardware */}
      {(kind === "mesh" || kind === "self") && (
        <g>
          <rect x={FX - 12} y={PY - IN} width={24} height={2 * IN} fill="url(#meshPat)" />
          <rect x={FX - 12} y={PY - IN} width={24} height={2 * IN} fill="url(#steelV)" opacity={0.25} />
          <Coupling x={FX - 52} w={44} mat="brass" ext={34} />
          <Coupling x={FX + 40} w={44} mat="brass" ext={34} />
          {/* hex cap on top */}
          <rect x={FX - 30} y={PY - IN - 92} width={60} height={42} rx={4} fill="url(#brassV)" />
          <rect x={FX - 38} y={PY - IN - 104} width={76} height={16} rx={4} fill="url(#brassV)" />
        </g>
      )}
      {kind === "self" && (
        <g>
          <rect x={FX - 150} y={PY + IN + 2} width={180} height={22} rx={6} fill="url(#brassH)" />
          <rect x={FX - 98} y={PY + 348} width={68} height={70} rx={8} fill="url(#brassV)" />
          <rect x={FX - 104} y={PY + 368} width={80} height={20} rx={4} fill="url(#brassV)" />
          <g transform={`translate(${FX - 64} ${PY + 378}) rotate(${flushOpen * 90})`}>
            <rect x={-6} y={-12} width={12} height={24} fill="url(#steelV)" />
            <rect x={-82} y={-13} width={110} height={26} rx={13} fill="#d3261f" />
            <rect x={-82} y={-13} width={110} height={8} rx={4} fill="#fff" opacity={0.35} />
          </g>
        </g>
      )}
      {kind === "mag" && (
        <g>
          {[0, 1, 2].map((i) => {
            const ph = (t * 0.7 + i / 3) % 1;
            return <ellipse key={i} cx={FX} cy={PY - 10} rx={36 + ph * 240} ry={26 + ph * 120} fill="none" stroke="#ff6a7a" strokeWidth={3} opacity={(1 - ph) * 0.45} filter="url(#blur2)" />;
          })}
          {/* housing cap */}
          <rect x={FX - 70} y={PY - IN - 96} width={140} height={84} rx={12} fill="url(#chromeV)" />
          <ellipse cx={FX} cy={PY - IN - 96} rx={70} ry={14} fill="url(#chromeH)" />
          <Coupling x={FX} w={150} ext={8} />
          {/* polished magnet rod with neodymium rings */}
          <rect x={FX - 19} y={PY - IN - 20} width={38} height={2 * IN + 6} rx={18} fill="url(#steelV)" />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={FX - 19} y={PY - IN + 8 + i * 38} width={38} height={6} fill="#20252b" opacity={0.6} />)}
          <rect x={FX - 11} y={PY - IN - 16} width={7} height={2 * IN} rx={3} fill="#fff" opacity={0.5} />
        </g>
      )}
      {kind === "sand" && (
        <g>
          <rect x={FX - 152} y={PY + IN + 2} width={304} height={22} rx={6} fill="url(#chromeH)" />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M ${FX - 110} ${PY + 140 + i * 60} q 110 ${-34} 220 0`} stroke="#fff" strokeWidth={4} fill="none" opacity={0.2}
              strokeDasharray="22 18" strokeDashoffset={-t * 90 * (i % 2 ? -1 : 1)} />
          ))}
          <rect x={FX - 22} y={PY + 352} width={44} height={30} rx={6} fill="url(#chromeV)" />
        </g>
      )}
      {/* pressure gauge on the clean side */}
      <Gauge x={830} y={PY - IN - 70} t={t} value={kind === "self" ? 0.72 - 0.05 * flushOpen : 0.7} />
    </g>
  );
};

export const Gauge: React.FC<{ x: number; y: number; t: number; value: number; r?: number }> = ({ x, y, t, value, r = 46 }) => {
  const a = -130 + 260 * clamp(value + Math.sin(t * 7) * 0.008);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-9} y={r - 4} width={18} height={70} fill="url(#brassV)" />
      <circle r={r + 8} fill="url(#chromeR)" />
      <circle r={r} fill="#f7f7f2" />
      {Array.from({ length: 11 }, (_, i) => {
        const an = ((-130 + i * 26) * Math.PI) / 180;
        return <line key={i} x1={Math.sin(an) * r * 0.72} y1={-Math.cos(an) * r * 0.72} x2={Math.sin(an) * r * 0.88} y2={-Math.cos(an) * r * 0.88} stroke={i > 8 ? "#d3261f" : "#333"} strokeWidth={2.5} />;
      })}
      <g transform={`rotate(${a})`}>
        <path d={`M -3 6 L 0 ${-r * 0.8} L 3 6 Z`} fill="#d3261f" />
      </g>
      <circle r={5} fill="#333" />
      <path d={`M ${-r * 0.7} ${-r * 0.5} A ${r} ${r} 0 0 1 ${r * 0.5} ${-r * 0.75}`} stroke="#fff" strokeWidth={6} fill="none" opacity={0.6} />
    </g>
  );
};
