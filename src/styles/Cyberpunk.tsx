import React from "react";
import { AbsoluteFill, random } from "remotion";
import {
  DESK_ITEMS, DeskLayer, MONITOR, OfficeDefs, WALL_BASE, WALL_ITEMS, WINDOW_GEOM, WallLayer,
  deskX, sx, wallX,
} from "../Office";
import { Worker, WorkerLook } from "../Worker";
import { FlyingSheet } from "../Sheet";
import { GROUND_Y, HEIGHT, WIDTH } from "../walk";
import { useWalkScene } from "./common";

const PINK = "#ff2bb4";
const CYAN = "#22f2ff";
const HORIZON = 520;
const floorYAt = (f: number) => HORIZON + f * (GROUND_Y - HORIZON); // floor line at depth factor f

// worker: base colours crushed to night, pink rim from behind (left), cyan from the front (right)
const RIM_LOOK: WorkerLook = { piece: () => ({ filter: "url(#rim)" }) };

// ---- neon ----------------------------------------------------------------------
const Tube: React.FC<{ x1: number; y1: number; x2: number; y2: number; col: string; on?: number; w?: number }> = ({
  x1, y1, x2, y2, col, on = 1, w = 7,
}) => (
  <g opacity={on}>
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={w * 3.2} strokeLinecap="round" opacity={0.35} filter="url(#neonGlow)" />
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={w} strokeLinecap="round" />
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffffff" strokeWidth={w * 0.35} strokeLinecap="round" opacity={0.85} />
  </g>
);

/** Deterministic neon flicker: mostly on, stutters in a few short bursts. */
const flick = (frame: number, key: string, rate = 0.06) => {
  const burst = random(`${key}-b-${Math.floor(frame / 9)}`) < rate * 2.2;
  if (!burst) return 0.94 + 0.06 * random(`${key}-n-${frame}`);
  return random(`${key}-f-${frame}`) < 0.45 ? 0.08 : 0.75 + 0.25 * random(`${key}-g-${frame}`);
};

const OpenSign: React.FC<{ x: number; frame: number }> = ({ x, frame }) => {
  const open = flick(frame, "open", 0.03);
  const hours = flick(frame, "247", 0.11);
  const frameTube = flick(frame, "frame", 0.02);
  const y = 420;
  const text = (s: string, cx: number, cy: number, size: number, col: string, on: number) => (
    <g opacity={on} fontFamily="'DejaVu Sans','Arial',sans-serif" fontWeight={700} fontSize={size} textAnchor="middle">
      <text x={cx} y={cy} fill="none" stroke={col} strokeWidth={14} opacity={0.4} filter="url(#neonGlow)">{s}</text>
      <text x={cx} y={cy} fill="none" stroke={col} strokeWidth={5.5} strokeLinejoin="round">{s}</text>
      <text x={cx} y={cy} fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.9}>{s}</text>
    </g>
  );
  return (
    <g>
      {/* light spill on the wall */}
      <ellipse cx={x} cy={y + 100} rx={330} ry={230} fill="url(#spillPink)" opacity={0.55 * (open + hours) / 2} />
      <rect x={x - 186} y={y} width={372} height={196} rx={26} fill="#0a0612" stroke="#1d1530" strokeWidth={4} />
      <g opacity={frameTube}>
        <rect x={x - 176} y={y + 10} width={352} height={176} rx={20} fill="none" stroke={PINK} strokeWidth={18} opacity={0.35} filter="url(#neonGlow)" />
        <rect x={x - 176} y={y + 10} width={352} height={176} rx={20} fill="none" stroke={PINK} strokeWidth={6} />
        <rect x={x - 176} y={y + 10} width={352} height={176} rx={20} fill="none" stroke="#fff" strokeWidth={2} opacity={0.8} />
      </g>
      {text("OPEN", x, y + 104, 86, CYAN, open)}
      {text("24/7", x, y + 166, 50, PINK, hours)}
      {/* hanging wires */}
      <line x1={x - 120} y1={204} x2={x - 120} y2={y} stroke="#1d1530" strokeWidth={3} />
      <line x1={x + 120} y1={204} x2={x + 120} y2={y} stroke="#1d1530" strokeWidth={3} />
    </g>
  );
};

// ---- night window ------------------------------------------------------------------
const NightWindow: React.FC<{ x: number; camX: number; t: number; frame: number; seed: string }> = ({ x, camX, t, frame, seed }) => {
  const { w, top, h } = WINDOW_GEOM;
  const L = x - w / 2;
  const id = `nw-${seed}`;
  const far = Array.from({ length: 16 }, (_, i) => ({
    wx: -1200 + i * 160 + random(`${seed}-fx-${i}`) * 50, bw: 110 + random(`${seed}-fw-${i}`) * 90,
    bh: 220 + random(`${seed}-fh-${i}`) * 420,
  }));
  const near = Array.from({ length: 10 }, (_, i) => ({
    wx: -1100 + i * 250 + random(`${seed}-nx-${i}`) * 60, bw: 150 + random(`${seed}-nw-${i}`) * 110,
    bh: 120 + random(`${seed}-nh-${i}`) * 300,
  }));
  const pFar = -camX * 0.12;
  const pNear = -camX * 0.28;
  const boards = [
    { i: 3, text: "NEO·RAMEN", col: PINK },
    { i: 6, text: "SYNTH-9", col: CYAN },
    { i: 1, text: "YUME", col: "#ffb03a" },
  ];
  const rain = Array.from({ length: 90 }, (_, i) => {
    const sp = 0.8 + 0.6 * random(`${seed}-rs-${i}`);
    const y = top - 80 + (((random(`${seed}-ry-${i}`) + t * 1.6 * sp) % 1) * (h + 160));
    const xx = L + random(`${seed}-rx-${i}`) * (w + 60) - (y - top) * 0.12;
    const len = 34 + 40 * random(`${seed}-rl-${i}`);
    return <line key={i} x1={xx} y1={y} x2={xx - len * 0.12} y2={y + len} stroke="#a9d8ff" strokeWidth={1.4} opacity={0.22 + 0.25 * random(`${seed}-ro-${i}`)} />;
  });
  const drops = Array.from({ length: 22 }, (_, i) => {
    const slide = random(`${seed}-ds-${i}`) > 0.7 ? ((t * 60 * random(`${seed}-dv-${i}`)) % 200) : 0;
    const dx = L + 20 + random(`${seed}-dx-${i}`) * (w - 40);
    const dy = top + 20 + random(`${seed}-dy-${i}`) * (h - 60) + slide;
    const r = 2 + 4 * random(`${seed}-dr-${i}`);
    return (
      <g key={i}>
        <circle cx={dx} cy={dy} r={r} fill="#ffffff" opacity={0.12} />
        <circle cx={dx - r * 0.3} cy={dy - r * 0.3} r={r * 0.35} fill="#ffffff" opacity={0.5} />
      </g>
    );
  });
  return (
    <g>
      <defs>
        <clipPath id={id}><rect x={L} y={top} width={w} height={h} /></clipPath>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0620" />
          <stop offset="0.65" stopColor="#2a0c3c" />
          <stop offset="1" stopColor="#4a1446" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect x={L} y={top} width={w} height={h} fill={`url(#${id}-sky)`} />
        {far.map((b, i) => {
          const bx = x + b.wx + pFar;
          return (
            <g key={`f${i}`}>
              <rect x={bx} y={top + h - b.bh} width={b.bw} height={b.bh} fill="#1a1032" />
              {Array.from({ length: 18 }, (_, j) => random(`${seed}-fl-${i}-${j}`) > 0.55 && (
                <rect key={j} x={bx + 10 + (j % 4) * (b.bw - 20) / 4} y={top + h - b.bh + 14 + Math.floor(j / 4) * 26}
                  width={8} height={5} fill={["#5fe8ff", "#ff6ad0", "#ffcc66"][j % 3]} opacity={0.7} />
              ))}
            </g>
          );
        })}
        {near.map((b, i) => {
          const bx = x + b.wx + pNear;
          const board = boards.find((q) => q.i === i);
          const on = board ? flick(frame, `${seed}-bb-${i}`, 0.05) : 1;
          return (
            <g key={`n${i}`}>
              <rect x={bx} y={top + h - b.bh} width={b.bw} height={b.bh} fill="#0b0618" />
              {board && (
                <g opacity={on}>
                  <rect x={bx + 10} y={top + h - b.bh - 120} width={b.bw - 20} height={96} rx={6} fill={board.col} opacity={0.25} filter="url(#neonGlow)" />
                  <rect x={bx + 10} y={top + h - b.bh - 120} width={b.bw - 20} height={96} rx={6} fill="#120820" stroke={board.col} strokeWidth={4} />
                  <text x={bx + b.bw / 2} y={top + h - b.bh - 60} textAnchor="middle" fontFamily="'DejaVu Sans',sans-serif"
                    fontWeight={700} fontSize={26} fill={board.col}>{board.text}</text>
                </g>
              )}
            </g>
          );
        })}
        <rect x={L} y={top + h * 0.55} width={w} height={h * 0.45} fill="url(#cityHaze)" />
        {rain}
        {drops}
      </g>
      {/* frame */}
      <rect x={L} y={top} width={w} height={h} fill="none" stroke="#0e0b18" strokeWidth={18} />
      <line x1={x} y1={top} x2={x} y2={top + h} stroke="#0e0b18" strokeWidth={12} />
      <line x1={L} y1={top + h * 0.38} x2={L + w} y2={top + h * 0.38} stroke="#0e0b18" strokeWidth={12} />
      <rect x={L - 9} y={top - 9} width={w + 18} height={h + 18} fill="none" stroke={PINK} strokeWidth={1.5} opacity={0.5} />
      <rect x={L - 24} y={top + h} width={w + 48} height={18} rx={4} fill="#14101f" />
    </g>
  );
};

export const CyberpunkWalk: React.FC = () => {
  const { frame, t, camX, pose, world, zoom } = useWalkScene();
  const wall = (wx: number) => wallX(wx, camX);
  const tubesX: number[] = [];
  for (let X = Math.floor((camX - 1600) / 700) * 700; X < camX + 1600; X += 700) tubesX.push(X);
  const desks = DESK_ITEMS.filter((d) => d.kind === "desk").map((d) => ({ ...d, x: deskX(d.wx, camX) }))
    .filter((d) => d.x > -400 && d.x < WIDTH + 400);

  // -- layers (built once, used for the scene and for its reflection) --
  const wallStuff = (
    <g>
      <rect x={0} y={0} width={WIDTH} height={WALL_BASE} fill="url(#nightWall)" />
      <g filter="url(#night)"><WallLayer camX={camX} t={t} bare /></g>
      {WALL_ITEMS.filter((i) => i.kind === "window").map((it) => {
        const x = wall(it.wx);
        if (x < -400 || x > WIDTH + 400) return null;
        return <NightWindow key={it.key} x={x} camX={camX + (it.camOffset ?? 0)} t={t} frame={frame} seed={it.seed!} />;
      })}
      {/* wall neon */}
      <Tube x1={0} y1={1262} x2={WIDTH} y2={1262} col={PINK} w={6} on={flick(frame, "base", 0.01)} />
      {[560, 1900, 3150].map((wx, i) => {
        const x = wall(wx);
        return <Tube key={wx} x1={x} y1={300} x2={x} y2={1190} col={i % 2 ? PINK : CYAN} on={flick(frame, `v${wx}`, 0.03)} />;
      })}
      <OpenSign x={wall(1640)} frame={frame} />
      {/* ceiling tubes on the far ceiling line */}
      {tubesX.map((X, i) => (
        <Tube key={X} x1={wall(X) - 130} y1={190} x2={wall(X) + 130} y2={190} col={i % 2 ? CYAN : PINK} on={flick(frame, `c${X}`, 0.02)} />
      ))}
    </g>
  );
  const deskStuff = (
    <g>
      <g filter="url(#night)"><DeskLayer camX={camX} t={t} /></g>
      {desks.map((d) => {
        const x = d.x + MONITOR.dx;
        return (
          <g key={d.key}>
            <rect x={x - 20} y={MONITOR.y - 20} width={MONITOR.w + 40} height={MONITOR.h + 40} fill={CYAN} opacity={0.18} filter="url(#neonGlow)" />
            <rect x={x} y={MONITOR.y} width={MONITOR.w} height={MONITOR.h} rx={4} fill="url(#screen)" />
            {Array.from({ length: 7 }, (_, i) => (
              <rect key={i} x={x + 12 + (i % 3) * 12} y={MONITOR.y + 12 + i * 16} height={7} rx={3}
                width={30 + random(`${d.seed}-cl-${i}`) * 110} fill={i % 2 ? "#ff7ad6" : "#9ff6ff"} opacity={0.85} />
            ))}
          </g>
        );
      })}
    </g>
  );
  const workerStuff = (
    <g transform={world}>
      <Worker pose={pose} t={t} shadow={false} look={RIM_LOOK} />
      <g filter="url(#rim)"><FlyingSheet t={t} /></g>
    </g>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#05040a" }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <OfficeDefs />
        <defs>
          <linearGradient id="nightWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0c0918" />
            <stop offset="1" stopColor="#170f26" />
          </linearGradient>
          <linearGradient id="cityHaze" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff4fc3" stopOpacity="0" />
            <stop offset="1" stopColor="#ff4fc3" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#063a4a" />
            <stop offset="1" stopColor="#2a0a40" />
          </linearGradient>
          <radialGradient id="spillPink" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={PINK} stopOpacity="0.55" />
            <stop offset="0.5" stopColor="#8a2bff" stopOpacity="0.2" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="floorFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.25" />
          </linearGradient>
          <mask id="floorMask" maskUnits="userSpaceOnUse" x={0} y={WALL_BASE} width={WIDTH} height={HEIGHT}>
            <rect x={0} y={WALL_BASE} width={WIDTH} height={HEIGHT - WALL_BASE} fill="url(#floorFade)" />
          </mask>
          <linearGradient id="hazeG" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={PINK} stopOpacity="0.10" />
            <stop offset="0.5" stopColor="#7a3cff" stopOpacity="0.04" />
            <stop offset="1" stopColor={CYAN} stopOpacity="0.10" />
          </linearGradient>
          <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <filter id="night" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0.075 0.01 0.01 0 0.012  0.01 0.065 0.02 0 0.01  0.02 0.02 0.12 0 0.03  0 0 0 1 0" />
          </filter>
          <filter id="rim" x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
            <feColorMatrix in="SourceGraphic" type="matrix" values="0.17 0.02 0.02 0 0.02  0.01 0.15 0.02 0 0.02  0.03 0.03 0.26 0 0.05  0 0 0 1 0" result="base" />
            <feOffset in="SourceAlpha" dx="6" dy="-2" result="sL" />
            <feComposite in="SourceAlpha" in2="sL" operator="out" result="eL" />
            <feGaussianBlur in="eL" stdDeviation="1.4" result="eLb" />
            <feFlood floodColor={PINK} />
            <feComposite in2="eLb" operator="in" result="pink" />
            <feOffset in="SourceAlpha" dx="-6" dy="-2" result="sR" />
            <feComposite in="SourceAlpha" in2="sR" operator="out" result="eR" />
            <feGaussianBlur in="eR" stdDeviation="1.4" result="eRb" />
            <feFlood floodColor={CYAN} />
            <feComposite in2="eRb" operator="in" result="cyan" />
            <feMerge><feMergeNode in="base" /><feMergeNode in="pink" /><feMergeNode in="cyan" /></feMerge>
          </filter>
          <filter id="wet" filterUnits="userSpaceOnUse" x={0} y={WALL_BASE} width={WIDTH} height={HEIGHT - WALL_BASE} colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.004 0.06" numOctaves="2" seed="3" result="rip" />
            <feDisplacementMap in="SourceGraphic" in2="rip" scale="14" xChannelSelector="R" yChannelSelector="G" result="d" />
            <feGaussianBlur in="d" stdDeviation="1.5 7" />
          </filter>
          <filter id="bloom" filterUnits="userSpaceOnUse" x={0} y={0} width={WIDTH} height={HEIGHT} colorInterpolationFilters="sRGB">
            <feComponentTransfer in="SourceGraphic" result="bright">
              <feFuncR type="linear" slope="1.8" intercept="-0.55" />
              <feFuncG type="linear" slope="1.8" intercept="-0.55" />
              <feFuncB type="linear" slope="1.8" intercept="-0.55" />
            </feComponentTransfer>
            <feGaussianBlur in="bright" stdDeviation="10" result="b1" />
            <feGaussianBlur in="bright" stdDeviation="34" result="b2" />
            <feComposite in="SourceGraphic" in2="b1" operator="arithmetic" k2="1" k3="0.7" result="s1" />
            <feComposite in="s1" in2="b2" operator="arithmetic" k2="1" k3="0.55" />
          </filter>
        </defs>

        <g filter="url(#bloom)">
          <rect width={WIDTH} height={HEIGHT} fill="#05040a" />
          <g transform={`translate(540 1250) scale(${zoom}) translate(-540 -1250)`}>
            {wallStuff}
            {/* wet floor: dark gloss + mirrored scene (each layer about its own floor line) */}
            <rect x={0} y={WALL_BASE} width={WIDTH} height={HEIGHT - WALL_BASE} fill="#06040c" />
            <g mask="url(#floorMask)">
              <g filter="url(#wet)" opacity={0.55}>
                <g transform={`translate(0 ${2 * WALL_BASE}) scale(1 -1)`}>{wallStuff}</g>
                <g transform={`translate(0 ${2 * 1420}) scale(1 -1)`}>{deskStuff}</g>
                <g transform={`translate(0 ${2 * GROUND_Y}) scale(1 -1)`}>{workerStuff}</g>
              </g>
              {/* reflections of the near ceiling tubes land on the floor at the same depth */}
              <g filter="url(#neonGlow)">
                {tubesX.map((X, i) => {
                  const x = sx(X + 350, camX, 1.3);
                  return <ellipse key={X} cx={x} cy={floorYAt(1.3) - 6} rx={190} ry={18} fill={i % 2 ? PINK : CYAN} opacity={0.5} />;
                })}
              </g>
            </g>
            {deskStuff}
            {/* light cones from the near ceiling tubes */}
            {tubesX.map((X, i) => {
              const x = sx(X + 350, camX, 1.3);
              return <path key={X} d={`M ${x - 180} 56 L ${x + 180} 56 L ${x + 420} 1700 L ${x - 420} 1700 Z`}
                fill="url(#cone)" opacity={0.16} style={{ mixBlendMode: "screen" }} />;
            })}
            {workerStuff}
            {/* near ceiling tubes */}
            {tubesX.map((X, i) => {
              const x = sx(X + 350, camX, 1.3);
              return <Tube key={X} x1={x - 175} y1={50} x2={x + 175} y2={50} col={i % 2 ? PINK : CYAN} w={10} on={flick(frame, `n${X}`, 0.02)} />;
            })}
            {/* haze */}
            <rect width={WIDTH} height={HEIGHT} fill="url(#hazeG)" style={{ mixBlendMode: "screen" }} />
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
