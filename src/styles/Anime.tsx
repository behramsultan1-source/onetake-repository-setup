import React from "react";
import { AbsoluteFill, random } from "remotion";
import {
  DeskLayer, OfficeDefs, WALL_BASE, WALL_ITEMS, WINDOW_GEOM, WallLayer, depthFactor, sx, wallX, F_WALL,
} from "../Office";
import { Palette, Worker, WorkerLook } from "../Worker";
import { FlyingSheet } from "../Sheet";
import { GROUND_Y, HEIGHT, SLIP_T, V, WIDTH, headCentre, lerp, smooth } from "../walk";
import { useWalkScene } from "./common";

const LINE = "#2b1d2a";

// ---- anime head (head-local coords, facing right; skull centre ≈ (10,-20)) ----------
const AnimeHead: React.FC<{ C: Palette; surprised: boolean; blink: boolean }> = ({ C, surprised, blink }) => (
  <g stroke={LINE} strokeWidth={3.5} strokeLinejoin="round">
    {/* back hair mass (behind the face) */}
    <path d="M -10 -96 L -46 -112 L -36 -84 L -82 -90 L -58 -58 L -96 -46 L -60 -26 L -86 2 L -50 6 L -62 34 L -30 22 L -18 -40 Z"
      fill="#36295a" />
    {/* face */}
    <path d="M -50 -34 Q -50 -108 16 -110 Q 72 -106 76 -46 Q 78 -26 74 -10 L 84 6 L 75 10
             Q 77 24 68 38 Q 58 56 38 62 Q 12 66 -12 46 Q -44 18 -50 -34 Z" fill={C.skin} />
    {/* hard cel shadow under the hair line and along the jaw */}
    <path d="M -12 46 Q 12 66 38 62 Q 20 56 4 36 Q -16 20 -30 6 Q -44 18 -12 46 Z" fill={C.skinShade} stroke="none" />
    {/* ear */}
    <path d="M -14 -24 Q -30 -26 -28 -6 Q -26 12 -10 10" fill={C.skinShade} />
    {/* eye: big, glossy; smaller iris + raised brow when surprised */}
    {blink && !surprised ? (
      <path d="M 30 -16 Q 46 -10 62 -16" fill="none" strokeWidth={5} />
    ) : (
      <g>
        <path d={surprised ? "M 28 -42 Q 50 -48 64 -36 L 62 6 Q 46 12 30 4 Z" : "M 28 -36 Q 50 -44 64 -32 L 62 4 Q 46 10 30 2 Z"} fill="#ffffff" />
        <ellipse cx={50} cy={surprised ? -16 : -12} rx={surprised ? 6 : 11} ry={surprised ? 10 : 19} fill="#3b6fd0" stroke="none" />
        <ellipse cx={50} cy={surprised ? -16 : -8} rx={surprised ? 3 : 6} ry={surprised ? 5 : 10} fill="#152452" stroke="none" />
        {!surprised && <path d="M 40 -4 Q 50 4 60 -4 L 60 4 Q 50 10 40 4 Z" fill="#7fb2ff" stroke="none" />}
        <circle cx={surprised ? 47 : 45} cy={surprised ? -21 : -22} r={surprised ? 3 : 6} fill="#ffffff" stroke="none" />
        <circle cx={55} cy={surprised ? -12 : -2} r={surprised ? 1.6 : 3} fill="#ffffff" stroke="none" />
        <path d={surprised ? "M 26 -44 Q 48 -54 68 -38" : "M 26 -36 Q 48 -48 68 -32"} fill="none" strokeWidth={7} strokeLinecap="round" />
      </g>
    )}
    <path d={surprised ? "M 30 -66 Q 48 -76 66 -64" : "M 32 -54 Q 48 -60 64 -54"} fill="none" stroke="#36295a" strokeWidth={6} strokeLinecap="round" />
    {/* nose + mouth */}
    <path d="M 74 -10 L 80 4" fill="none" strokeWidth={2.5} />
    {surprised ? (
      <ellipse cx={62} cy={34} rx={7} ry={10} fill="#7a2030" />
    ) : (
      <path d="M 56 32 Q 62 35 68 31" fill="none" strokeWidth={3} strokeLinecap="round" />
    )}
    {/* spiky fringe + crown, with a hair highlight band */}
    <path d="M -40 -40 L -44 -84 L -18 -100 L -6 -128 L 16 -108 L 40 -126 L 48 -100 L 78 -104 L 70 -78 L 92 -64
             L 66 -56 L 74 -32 L 52 -46 L 44 -26 L 32 -50 L 14 -40 L 8 -64 L -8 -40 L -16 -58 Z" fill="#3d2f66" />
    <path d="M -22 -90 L 2 -104 L 30 -100 L 56 -94 L 60 -84 L 34 -88 L 8 -90 L -16 -80 Z" fill="#8a76c8" stroke="none" />
    <path d="M 6 -88 L 14 -94 L 20 -86 Z M 40 -84 L 48 -90 L 52 -82 Z" fill="#c9bdf0" stroke="none" />
  </g>
);

// cel shading per piece: dark outline + hard-edged second tone on the side away from the sun
const CelFilter: React.FC = () => (
  <filter id="cel" x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
    <feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="dil" />
    <feFlood floodColor={LINE} />
    <feComposite in2="dil" operator="in" result="line" />
    <feOffset in="SourceAlpha" dx="-11" dy="-8" result="sh" />
    <feComposite in="SourceAlpha" in2="sh" operator="out" result="shMask" />
    <feColorMatrix in="SourceGraphic" type="matrix" values="0.74 0 0 0 0  0 0.68 0 0 0.01  0 0 0.84 0 0.05  0 0 0 1 0" result="dark" />
    <feComposite in="dark" in2="shMask" operator="in" result="shade" />
    <feMerge><feMergeNode in="line" /><feMergeNode in="SourceGraphic" /><feMergeNode in="shade" /></feMerge>
  </filter>
);

const PaintedWindow: React.FC<{ x: number; t: number; seed: string; camX: number }> = ({ x, t, seed, camX }) => {
  const { w, top, h } = WINDOW_GEOM;
  const L = x - w / 2;
  const id = `aw-${seed}`;
  const clouds = Array.from({ length: 5 }, (_, i) => ({
    cx: L + ((random(`${seed}-cx${i}`) * (w + 300) + t * 14 - camX * 0.1) % (w + 300)) - 150 + 150,
    cy: top + 60 + random(`${seed}-cy${i}`) * 260,
    s: 0.7 + random(`${seed}-cs${i}`) * 0.8,
  }));
  return (
    <g>
      <defs>
        <clipPath id={id}><rect x={L} y={top} width={w} height={h} /></clipPath>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f9fe0" />
          <stop offset="0.7" stopColor="#a9d6f5" />
          <stop offset="1" stopColor="#ffe8c4" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect x={L} y={top} width={w} height={h} fill={`url(#${id}-sky)`} />
        {clouds.map((c, i) => (
          <g key={i} transform={`translate(${c.cx} ${c.cy}) scale(${c.s})`} filter="url(#softCloud)">
            <ellipse cx={0} cy={0} rx={90} ry={34} fill="#ffffff" />
            <circle cx={-34} cy={-22} r={34} fill="#ffffff" />
            <circle cx={18} cy={-34} r={44} fill="#ffffff" />
            <ellipse cx={0} cy={14} rx={86} ry={16} fill="#d9e6f5" />
          </g>
        ))}
        <path d={`M ${L} ${top + h} L ${L} ${top + h - 90} Q ${L + 80} ${top + h - 140} ${L + 160} ${top + h - 100}
          Q ${L + 260} ${top + h - 170} ${L + 340} ${top + h - 110} Q ${L + 400} ${top + h - 130} ${L + w} ${top + h - 96} L ${L + w} ${top + h} Z`}
          fill="#8cc38a" opacity={0.85} />
      </g>
      <rect x={L} y={top} width={w} height={h} fill="none" stroke="#f9f3e6" strokeWidth={18} />
      <line x1={x} y1={top} x2={x} y2={top + h} stroke="#f9f3e6" strokeWidth={12} />
      <line x1={L} y1={top + h * 0.38} x2={L + w} y2={top + h * 0.38} stroke="#f9f3e6" strokeWidth={12} />
    </g>
  );
};

/** 0 → 1 → 0 envelope of the face close-up after the slip. */
const closeUp = (t: number) => {
  const a = smooth((t - (SLIP_T + 0.02)) / 0.14);
  const b = 1 - smooth((t - 3.55) / 0.32);
  return Math.min(a, b);
};

export const AnimeWalk: React.FC = () => {
  const { frame, t, camX, pose, world, zoom } = useWalkScene();
  const surprised = t >= SLIP_T && t < 3.95;
  const blink = Math.floor(t * 60) % 170 < 7;
  const look: WorkerLook = {
    capsuleArms: true,
    piece: () => ({ filter: "url(#cel)" }),
    head: (C) => <AnimeHead C={C} surprised={surprised} blink={blink} />,
    palette: {
      skin: "#ffe2cf", skinShade: "#f4bfa6", shirt: "#fbfcff", shirtShade: "#dfe6f7", shirtFar: "#cfd8ee",
      cuff: "#eef2fb", cuffFar: "#cfd8ee", collar: "#ffffff", tie: "#d8324a", tieShade: "#a92238", tieHi: "#00000000",
      pants: "#3c4670", pantsFar: "#2e365a", crease: "#00000000", belt: "#2a2438", buckle: "#e8c65a",
      shoe: "#4a3226", shoeFar: "#3a271e", shoeLine: "#6a4a38", sole: "#2a1d18",
    },
  };

  // face close-up: scale about the head, which slides to the upper middle of the frame
  const m = closeUp(t);
  const head = headCentre(pose);
  const hx = head.x - camX + WIDTH / 2;
  const hy = head.y;
  const Z = zoom * (1 + 1.7 * m);
  const fx = lerp(540, hx + 40, m);
  const fy = lerp(1250, hy - 10, m);
  const cy = lerp(1250, 820, m);
  const shakeOn = t > SLIP_T && t < SLIP_T + 0.3;
  const shx = shakeOn ? (random(`sx${Math.floor(frame / 2)}`) - 0.5) * 14 : 0;
  const shy = shakeOn ? (random(`sy${Math.floor(frame / 2)}`) - 0.5) * 14 : 0;
  const camT = `translate(${540 + shx} ${cy + shy}) scale(${Z}) translate(${-fx} ${-fy})`;
  const pop = t < SLIP_T + 0.06 ? 0 : 1 - Math.exp(-14 * (t - SLIP_T - 0.06)) * Math.cos(20 * (t - SLIP_T - 0.06));

  // floor planks: board seams move at the depth of each row
  const rows = [1300, 1360, 1430, 1510, 1600, 1700, 1820, 1960];
  const fBottom = depthFactor(1920);
  const seams = [];
  for (let X = Math.floor((camX - 1600) / 420) * 420; X < camX + 1600; X += 420) {
    seams.push(<line key={X} x1={sx(X, camX, F_WALL)} y1={WALL_BASE} x2={sx(X, camX, fBottom)} y2={1920} stroke="#8a5530" strokeWidth={2.5} opacity={0.55} />);
  }
  const windows = WALL_ITEMS.filter((i) => i.kind === "window").map((it) => ({ ...it, x: wallX(it.wx, camX) }))
    .filter((w) => w.x > -800 && w.x < WIDTH + 800);

  return (
    <AbsoluteFill style={{ backgroundColor: "#f4e2c2" }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <OfficeDefs />
        <defs>
          <CelFilter />
          <filter id="paintBG" colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values="1.25" result="s" />
            <feComponentTransfer in="s">
              <feFuncR type="discrete" tableValues="0.12 0.3 0.48 0.64 0.78 0.9 0.98" />
              <feFuncG type="discrete" tableValues="0.1 0.27 0.44 0.6 0.75 0.88 0.97" />
              <feFuncB type="discrete" tableValues="0.1 0.25 0.4 0.55 0.7 0.83 0.94" />
            </feComponentTransfer>
            <feGaussianBlur stdDeviation="0.8" />
          </filter>
          <filter id="softCloud" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" /></filter>
          <filter id="rayBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16" /></filter>
          <linearGradient id="wallA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fbeed6" />
            <stop offset="1" stopColor="#f0d4a8" />
          </linearGradient>
          <linearGradient id="woodA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c48651" />
            <stop offset="1" stopColor="#9c6438" />
          </linearGradient>
          <linearGradient id="ray" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff6d6" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffe0a0" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="focusWhite" cx="0.5" cy="0.42" r="0.7">
            <stop offset="0.3" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0.85" />
          </radialGradient>
        </defs>

        <g transform={camT}>
          <rect x={-200} y={-200} width={WIDTH + 400} height={WALL_BASE + 200} fill="url(#wallA)" />
          <g filter="url(#paintBG)"><WallLayer camX={camX} t={t} bare /></g>
          {windows.map((w) => <PaintedWindow key={w.key} x={w.x} t={t} seed={w.seed!} camX={camX} />)}
          {/* wooden floor */}
          <rect x={-200} y={WALL_BASE} width={WIDTH + 400} height={HEIGHT} fill="url(#woodA)" />
          {rows.map((y, i) => <rect key={y} x={-200} y={y} width={WIDTH + 400} height={(rows[i + 1] ?? 2100) - y}
            fill={i % 2 ? "#b77a47" : "#c48b56"} opacity={0.55} />)}
          {seams}
          {rows.map((y) => <line key={`r${y}`} x1={-200} x2={WIDTH + 200} y1={y} y2={y} stroke="#7d4a28" strokeWidth={2} opacity={0.5} />)}
          {/* sun patches on the floor + light rays from each window */}
          {windows.map((w) => {
            const { w: ww, top, h } = WINDOW_GEOM;
            const L = w.x - ww / 2;
            return (
              <g key={`ray-${w.key}`}>
                <polygon points={`${L + 260},${WALL_BASE + 40} ${L + ww + 300},${WALL_BASE + 40} ${L + ww + 560},${GROUND_Y + 160} ${L + 480},${GROUND_Y + 160}`}
                  fill="#fff2c8" opacity={0.42} style={{ mixBlendMode: "screen" }} />
                <polygon filter="url(#rayBlur)" points={`${L},${top} ${L + ww},${top} ${L + ww + 560},${GROUND_Y + 160} ${L + 480},${GROUND_Y + 160} ${L},${top + h}`}
                  fill="url(#ray)" opacity={0.6} style={{ mixBlendMode: "screen" }} />
              </g>
            );
          })}
          <g filter="url(#paintBG)"><DeskLayer camX={camX} t={t} /></g>
          <g transform={world}>
            <ellipse cx={pose.hip.x + 30} cy={GROUND_Y + 2} rx={200} ry={18} fill="#6b3a1c" opacity={0.3} />
            <Worker pose={pose} t={t} shadow={false} look={look} />
            <g filter="url(#cel)"><FlyingSheet t={t} /></g>
          </g>
          {/* sweat drop + shock marks (in world, so they ride with the zoom) */}
          {surprised && (
            <g transform={`translate(${hx - 70} ${hy - 70 + Math.min(1, (t - SLIP_T) / 0.8) * 26})`}>
              <path d="M 0 -34 Q 22 -2 14 14 Q 0 28 -14 14 Q -22 -2 0 -34 Z" fill="#8fd0ff" stroke={LINE} strokeWidth={3} />
              <path d="M -6 2 Q -8 10 -2 14" stroke="#ffffff" strokeWidth={4} fill="none" strokeLinecap="round" />
            </g>
          )}
          {surprised && (
            <g stroke={LINE} strokeWidth={5} strokeLinecap="round">
              <line x1={hx + 30} y1={hy - 120} x2={hx + 40} y2={hy - 150} />
              <line x1={hx + 70} y1={hy - 108} x2={hx + 96} y2={hy - 132} />
              <line x1={hx + 96} y1={hy - 80} x2={hx + 130} y2={hy - 94} />
            </g>
          )}
        </g>

        {/* speed (focus) lines during the close-up */}
        {m > 0.02 && (
          <g opacity={m}>
            <rect width={WIDTH} height={HEIGHT} fill="url(#focusWhite)" />
            {Array.from({ length: 90 }, (_, i) => {
              const seed = `fl-${i}-${Math.floor(frame / 2)}`;
              const a = (i / 90) * Math.PI * 2 + (random(seed) - 0.5) * 0.05;
              const r0 = 380 + random(`${seed}-r`) * 260;
              const wdt = 0.006 + random(`${seed}-w`) * 0.012;
              const cxs = 560, cys = 800;
              const p = (r: number, da: number) => `${cxs + Math.cos(a + da) * r},${cys + Math.sin(a + da) * r * 1.25}`;
              return <polygon key={i} points={`${p(r0, 0)} ${p(1700, -wdt)} ${p(1700, wdt)}`} fill={LINE} opacity={0.85} />;
            })}
          </g>
        )}
        {/* red "!?" */}
        {surprised && (
          <g transform={`translate(${lerp(hx + 260, 820, m)} ${lerp(hy - 200, 500, m)}) rotate(-10) scale(${pop * (0.9 + 0.6 * m)})`}
            fontFamily="'DejaVu Sans',sans-serif" fontWeight={900} fontStyle="italic" fontSize={170} textAnchor="middle">
            <text x={0} y={60} fill="none" stroke={LINE} strokeWidth={26} strokeLinejoin="round">!?</text>
            <text x={0} y={60} fill="none" stroke="#ffffff" strokeWidth={14} strokeLinejoin="round">!?</text>
            <text x={0} y={60} fill="#e8202f">!?</text>
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};

export type { V };
