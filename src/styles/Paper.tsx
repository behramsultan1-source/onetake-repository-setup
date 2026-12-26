import React from "react";
import { AbsoluteFill, random } from "remotion";
import { DESK_ITEMS, OfficeDefs, WALL_BASE, WALL_ITEMS, deskX, renderDeskItem, renderWallItem, wallX, depthFactor } from "../Office";
import { Worker, WorkerLook } from "../Worker";
import { FlyingSheet } from "../Sheet";
import { GROUND_Y, HEIGHT, Pose, V, WIDTH } from "../walk";
import { useWalkScene } from "./common";

const STEP_FPS = 12; // "on twos" at 24 fps

// warm, cosy craft-paper palette for the worker
const WARM = {
  skin: "#eab48c", skinShade: "#d39a72", hair: "#5a3524", eye: "#3b2418", earLine: "#b47a58", mouth: "#a2523e",
  shirt: "#f4e4c4", shirtShade: "#e2c99e", shirtFar: "#d9bf93", armEdge: "#d8bd90", armEdgeFar: "#c9ad80",
  cuff: "#eadbb8", cuffFar: "#d2b98e", collar: "#fbf0d8",
  tie: "#b8432f", tieShade: "#8f3022", tieHi: "#00000000",
  pants: "#6e4a39", pantsFar: "#583a2d", crease: "#00000000", belt: "#3b2a22", buckle: "#d4a64a",
  shoe: "#3b2a24", shoeFar: "#2e201b", shoeLine: "#5a4238", sole: "#7a5a45",
  paper: "#fff8e8", paperAlt: "#f6ebd2", paperEdge: "#e2d2b0", ink: "#c7b08a",
};

/** A filter that turns flat shapes into cut craft paper. `warm` also grades office colours. */
const PaperFilter: React.FC<{ id: string; warm?: boolean; shadow?: [number, number, number] }> = ({ id, warm, shadow = [4, 6, 4] }) => (
  <filter id={id} x="-15%" y="-15%" width="130%" height="135%" colorInterpolationFilters="sRGB">
    {warm ? (
      <feColorMatrix in="SourceGraphic" type="matrix"
        values="0.74 0.36 0.06 0 0.03  0.16 0.78 0.08 0 0.02  0.12 0.24 0.48 0 0  0 0 0 1 0" result="src" />
    ) : (
      <feColorMatrix in="SourceGraphic" type="identity" result="src" />
    )}
    <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="11" result="edgeN" />
    <feDisplacementMap in="src" in2="edgeN" scale="6" xChannelSelector="R" yChannelSelector="G" result="cut" />
    {/* paper fibre: dark specks and pale streaks */}
    <feTurbulence type="fractalNoise" baseFrequency="0.55 0.9" numOctaves="3" seed="5" result="fib" />
    <feColorMatrix in="fib" type="matrix" values="0 0 0 0 0.28  0 0 0 0 0.17  0 0 0 0 0.08  -1.0 0 0 0 0.58" result="dark" />
    <feComposite in="dark" in2="cut" operator="in" result="darkIn" />
    <feColorMatrix in="fib" type="matrix" values="0 0 0 0 1  0 0 0 0 0.97  0 0 0 0 0.9  0 1.0 0 0 -0.6" result="light" />
    <feComposite in="light" in2="cut" operator="in" result="lightIn" />
    {/* pale cut edge */}
    <feMorphology in="cut" operator="erode" radius="1.6" result="er" />
    <feComposite in="cut" in2="er" operator="out" result="edgeA" />
    <feFlood floodColor="#fff4dc" floodOpacity="0.55" />
    <feComposite in2="edgeA" operator="in" result="edge" />
    {/* soft drop shadow onto the layer beneath */}
    <feGaussianBlur in="cut" stdDeviation={shadow[2]} result="sb" />
    <feOffset in="sb" dx={shadow[0]} dy={shadow[1]} result="so" />
    <feFlood floodColor="#3a2010" floodOpacity="0.42" />
    <feComposite in2="so" operator="in" result="shadow" />
    <feMerge>
      <feMergeNode in="shadow" /><feMergeNode in="cut" /><feMergeNode in="darkIn" />
      <feMergeNode in="lightIn" /><feMergeNode in="edge" />
    </feMerge>
  </filter>
);

/** Deep-subtract a vector from every {x,y} in the pose (draw the body hip-relative). */
const shift = <T,>(o: T, d: V): T => {
  if (Array.isArray(o)) return o.map((v) => shift(v, d)) as T;
  if (o && typeof o === "object") {
    const r = o as Record<string, unknown>;
    if (typeof r.x === "number" && typeof r.y === "number" && Object.keys(r).length === 2)
      return { x: (r.x as number) - d.x, y: (r.y as number) - d.y } as T;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(r)) out[k] = shift(r[k], d);
    return out as T;
  }
  return o;
};

export const PaperWalk: React.FC = () => {
  const { t, step, camX, pose, zoom } = useWalkScene(STEP_FPS);
  const j = (key: string, amp = 1.3) =>
    `translate(${((random(`jx-${key}-${step}`) - 0.5) * 2 * amp).toFixed(2)} ${((random(`jy-${key}-${step}`) - 0.5) * 2 * amp).toFixed(2)})`;
  const look: WorkerLook = { palette: WARM, pins: true, piece: (k) => ({ filter: "url(#pp)", transform: j(k, 1.0) }) };
  const hip = pose.hip;
  const local = shift(pose, { x: hip.x, y: 0 }) as Pose;
  const exposure = (random(`exp-${step}`) - 0.5) * 0.05;

  // floor strips: each moves at the depth of its top edge (the walking strip at exactly 1.0)
  const strips = [
    { y0: WALL_BASE, y1: 1420, col: "#b07c55" },
    { y0: 1420, y1: GROUND_Y, col: "#a16d49" },
    { y0: GROUND_Y, y1: HEIGHT, col: "#8e5d3e" },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#2b1a12" }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <OfficeDefs />
        <defs>
          <PaperFilter id="pp" />
          <PaperFilter id="ppWarm" warm />
          <PaperFilter id="ppFlat" shadow={[0, 5, 6]} />
          <radialGradient id="lamp" cx="0.5" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.25" />
            <stop offset="1" stopColor="#3a1c0c" stopOpacity="0.45" />
          </radialGradient>
        </defs>

        <g transform={`${j("cam", 0.8)} translate(540 1250) scale(${zoom}) translate(-540 -1250)`}>
          {/* wall: kraft sheet, wainscot band, ceiling strip */}
          <g filter="url(#ppFlat)">
            <rect x={-40} y={-40} width={WIDTH + 80} height={WALL_BASE + 40} fill="#e8c69d" />
          </g>
          {/* polka-dot wallpaper punched from paper */}
          <g opacity={0.35}>
            {Array.from({ length: 140 }, (_, i) => {
              const col = i % 14, row = Math.floor(i / 14);
              const X = col * 130 + (row % 2) * 65;
              const x = ((X - camX * 0.75) % 1820 + 1820) % 1820 - 200;
              return <circle key={i} cx={x} cy={250 + row * 85} r={9} fill="#f6dcb6" />;
            })}
          </g>
          <g filter="url(#ppFlat)">
            <rect x={-40} y={1060} width={WIDTH + 80} height={WALL_BASE - 1060} fill="#c8734f" />
          </g>
          <g filter="url(#ppFlat)"><rect x={-40} y={-40} width={WIDTH + 80} height={236} fill="#d9a878" /></g>
          {/* wall items, each cut from paper in its own frame so texture sticks to it */}
          {WALL_ITEMS.map((it) => {
            const x = wallX(it.wx, camX);
            if (x < -400 || x > WIDTH + 400) return null;
            return (
              <g key={it.key} transform={`translate(${x} 0) ${j(it.key)}`}>
                <g filter="url(#ppWarm)">{renderWallItem(it, 0, camX, t)}</g>
              </g>
            );
          })}
          {/* floor strips with board seams */}
          {strips.map((s, i) => {
            const f = depthFactor(s.y0);
            const seams = [];
            for (let X = Math.floor((camX - 1400) / 240) * 240; X < camX + 1600; X += 240) {
              const x = (X - camX) * f + 540;
              seams.push(<line key={X} x1={x} y1={s.y0 + 4} x2={x} y2={s.y1} stroke="#6e4430" strokeWidth={3} opacity={0.55} />);
            }
            return (
              <g key={i} filter="url(#ppFlat)">
                <rect x={-40} y={s.y0} width={WIDTH + 80} height={s.y1 - s.y0 + 40} fill={s.col} />
                {seams}
              </g>
            );
          })}
          {DESK_ITEMS.map((it) => {
            const x = deskX(it.wx, camX);
            if (x < -400 || x > WIDTH + 400) return null;
            return (
              <g key={it.key} transform={`translate(${x} 0) ${j(it.key)}`}>
                <g filter="url(#ppWarm)">{renderDeskItem(it, 0, t)}</g>
              </g>
            );
          })}
          {/* the worker: hip-relative so the paper texture rides with him */}
          <g transform={`translate(${WIDTH / 2 - camX + hip.x} 0)`}>
            <ellipse cx={30} cy={GROUND_Y + 6} rx={200} ry={16} fill="#3a2010" opacity={0.28} filter="url(#ppFlat)" />
            <Worker pose={local} t={t} shadow={false} look={look} />
          </g>
          <g transform={`translate(${WIDTH / 2 - camX} 0) ${j("sheet", 1.5)}`}>
            <g filter="url(#pp)"><FlyingSheet t={t} /></g>
          </g>
        </g>
        {/* warm lamp light + per-step exposure flicker */}
        <rect width={WIDTH} height={HEIGHT} fill="url(#lamp)" style={{ mixBlendMode: "multiply" }} />
        <rect width={WIDTH} height={HEIGHT} fill={exposure > 0 ? "#fff3dc" : "#2a1408"} opacity={Math.abs(exposure)} />
      </svg>
    </AbsoluteFill>
  );
};
