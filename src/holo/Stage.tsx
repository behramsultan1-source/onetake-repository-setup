import React from "react";
import { random } from "remotion";
import { F_WALL, WALL_BASE, depthFactor, sx } from "../Office";
import { GROUND_Y, HEIGHT, WIDTH, lastStrike } from "../walk";
import { CYAN, CYAN_HI } from "./effects";

export const FLOOR_FRONT = 1650; // near edge of the holographic floor
const F_FRONT = depthFactor(FLOOR_FRONT);

/** Glowing perspective grid. Receding lines are anchored in world x, so at the
 * walking line they move at exactly the feet's speed. */
export const GridFloor: React.FC<{ camX: number }> = ({ camX }) => {
  const spacing = 110;
  const lines = [];
  for (let X = Math.floor((camX - 1500) / spacing) * spacing; X < camX + 1500; X += spacing) {
    const major = Math.round(X / spacing) % 4 === 0;
    lines.push(
      <line key={X} x1={sx(X, camX, F_WALL)} y1={WALL_BASE} x2={sx(X, camX, F_FRONT)} y2={FLOOR_FRONT}
        stroke={major ? CYAN_HI : CYAN} strokeWidth={major ? 2.2 : 1.2} opacity={major ? 0.7 : 0.4} />,
    );
  }
  // rows equally spaced in depth (z ~ 1/f)
  const rows = Array.from({ length: 10 }, (_, i) => {
    const z = 1 / F_FRONT + (i / 9) * (1 / F_WALL - 1 / F_FRONT);
    const y = depthFactor(0) * 0 + 520 + (1 / z) * (GROUND_Y - 520);
    return <line key={i} x1={0} x2={WIDTH} y1={y} y2={y} stroke={CYAN} strokeWidth={1.3}
      opacity={0.25 + 0.4 * (1 - i / 9)} />;
  });
  return (
    <g>
      <defs>
        <linearGradient id="floorHaze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={CYAN} stopOpacity="0.02" />
          <stop offset="1" stopColor={CYAN} stopOpacity="0.14" />
        </linearGradient>
      </defs>
      <rect x={0} y={WALL_BASE} width={WIDTH} height={FLOOR_FRONT - WALL_BASE} fill="url(#floorHaze)" />
      <g filter="url(#softGlow)">
        {rows}
        {lines}
        <line x1={0} x2={WIDTH} y1={FLOOR_FRONT} y2={FLOOR_FRONT} stroke={CYAN_HI} strokeWidth={3} />
        <line x1={0} x2={WIDTH} y1={WALL_BASE} y2={WALL_BASE} stroke={CYAN} strokeWidth={2} opacity={0.6} />
      </g>
    </g>
  );
};

/** In world space: light pool under the worker and a ripple at every heel strike. */
export const FloorFx: React.FC<{ t: number; hipX: number }> = ({ t, hipX }) => (
  <g>
    <defs>
      <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={CYAN} stopOpacity="0.35" />
        <stop offset="1" stopColor={CYAN} stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx={hipX + 30} cy={GROUND_Y + 2} rx={260} ry={40} fill="url(#pool)" />
    {[0, 0.5].map((off) => {
      const s = lastStrike(t, off);
      if (s.since > 0.7) return null;
      const k = s.since / 0.7;
      const r = 20 + 150 * Math.sqrt(k);
      return (
        <ellipse key={off} cx={s.x + 10} cy={GROUND_Y} rx={r} ry={r * 0.13} fill="none"
          stroke={CYAN_HI} strokeWidth={3 * (1 - k) + 0.5} opacity={0.9 * (1 - k)} />
      );
    })}
  </g>
);

/** Projector disc below the floor: fixed on screen (the camera tracks the worker,
 * the projection scrolls the office through it). */
export const Projector: React.FC<{ t: number }> = ({ t }) => {
  const cx = WIDTH / 2, cy = 1748, rx = 430, ry = 62;
  const rings = [
    { k: 0.95, dash: "60 18", speed: 90, w: 3 },
    { k: 0.8, dash: "8 10", speed: -140, w: 4 },
    { k: 0.64, dash: "120 40 10 40", speed: 60, w: 2.5 },
    { k: 0.46, dash: "4 8", speed: -220, w: 3 },
    { k: 0.28, dash: "30 14", speed: 160, w: 2 },
  ];
  const motes = Array.from({ length: 46 }, (_, i) => {
    const speed = 0.25 + 0.35 * random(`mote-v-${i}`);
    const k = (t * speed + random(`mote-o-${i}`)) % 1;
    const x0 = cx + (random(`mote-x-${i}`) - 0.5) * 2 * rx * 0.85;
    const x = x0 + (x0 - cx) * 0.5 * k;
    const y = cy - 20 - k * 520;
    return <circle key={i} cx={x} cy={y} r={1.4 + 1.6 * random(`mote-r-${i}`)} fill={CYAN_HI}
      opacity={0.7 * Math.sin(Math.PI * k)} />;
  });
  const markers = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 + t * 0.9;
    const front = Math.sin(a) > 0;
    return <circle key={i} cx={cx + Math.cos(a) * rx * 0.88} cy={cy + Math.sin(a) * ry * 0.88} r={front ? 5 : 3}
      fill={CYAN_HI} opacity={front ? 0.95 : 0.35} />;
  });
  return (
    <g>
      <defs>
        <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={CYAN} stopOpacity="0.32" />
          <stop offset="0.35" stopColor={CYAN} stopOpacity="0.1" />
          <stop offset="1" stopColor={CYAN} stopOpacity="0" />
        </linearGradient>
        <radialGradient id="core" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.3" stopColor={CYAN} stopOpacity="0.6" />
          <stop offset="1" stopColor={CYAN} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="discBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d2a30" />
          <stop offset="1" stopColor="#02080a" />
        </linearGradient>
      </defs>
      {/* light cone up into the projection */}
      <path className="add" d={`M ${cx - rx * 0.92} ${cy} L ${-80} ${WALL_BASE - 200} L ${WIDTH + 80} ${WALL_BASE - 200} L ${cx + rx * 0.92} ${cy} Z`}
        fill="url(#beam)" opacity={0.75 + 0.08 * Math.sin(t * 23)} />
      {/* disc body */}
      <path d={`M ${cx - rx} ${cy} L ${cx - rx} ${cy + 46} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy + 46} L ${cx + rx} ${cy} Z`}
        fill="url(#discBody)" />
      <ellipse cx={cx} cy={cy + 46} rx={rx} ry={ry} fill="none" stroke={CYAN} strokeWidth={1.5} opacity={0.35} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#061417" stroke={CYAN_HI} strokeWidth={3} filter="url(#softGlow)" />
      <g className="add" filter="url(#softGlow)">
        {rings.map((r, i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={rx * r.k} ry={ry * r.k} fill="none" stroke={CYAN}
            strokeWidth={r.w} strokeDasharray={r.dash} strokeDashoffset={t * r.speed} opacity={0.85} />
        ))}
        {markers}
        <ellipse cx={cx} cy={cy} rx={120} ry={34} fill="url(#core)" opacity={0.85 + 0.15 * Math.sin(t * 17)} />
        {motes}
      </g>
      {/* emitter slats on the rim */}
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI;
        const x = cx - Math.cos(a) * rx * 0.985;
        const y = cy + Math.sin(a) * ry + 14;
        return <rect key={i} x={x - 6} y={y} width={12} height={18} rx={2} fill={CYAN}
          opacity={0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 6 - i * 0.6))} />;
      })}
    </g>
  );
};

export const Scanlines: React.FC<{ t: number }> = ({ t }) => {
  // a soft bright band sweeps down every 1.6 s; overlay blend leaves black black
  const k = (t / 1.6) % 1;
  const y = -300 + k * (HEIGHT + 600);
  return (
    <g>
      <rect width={WIDTH} height={HEIGHT} fill="url(#scan)" />
      <rect x={0} y={y - 140} width={WIDTH} height={280} fill="url(#band)" style={{ mixBlendMode: "overlay" }} />
      <rect x={0} y={y - 2} width={WIDTH} height={3} fill={CYAN_HI} opacity={0.12} className="add" />
    </g>
  );
};
