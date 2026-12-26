import React from "react";
import { AbsoluteFill, random } from "remotion";
import { DESK_ITEMS, OfficeDefs, WALL_BASE, WALL_ITEMS, deskX, renderDeskItem, renderWallItem, wallX, depthFactor } from "../Office";
import { Palette, Worker, WorkerLook } from "../Worker";
import { FlyingSheet } from "../Sheet";
import { GROUND_Y, HEIGHT, Pose, V, WIDTH } from "../walk";
import { useWalkScene } from "./common";

const STEP_FPS = 12;

/** Plasticine: height = blurred silhouette + thumb presses + fingerprint grain, lit warm. */
const ClayFilter: React.FC<{ id: string; seed: number; region?: "box" | "frame"; soft?: number }> = ({ id, seed, region = "box", soft = 9 }) => (
  <filter id={id} colorInterpolationFilters="sRGB"
    {...(region === "frame"
      ? { filterUnits: "userSpaceOnUse", x: -80, y: -80, width: WIDTH + 160, height: HEIGHT + 160 }
      : { x: "-25%", y: "-25%", width: "150%", height: "150%" })}>
    <feGaussianBlur in="SourceAlpha" stdDeviation={soft} result="hb" />
    <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed={seed} result="press" />
    <feTurbulence type="turbulence" baseFrequency="0.22 0.3" numOctaves="2" seed={seed + 4} result="print" />
    <feComposite in="hb" in2="press" operator="arithmetic" k2="1" k3="0.2" result="h1" />
    <feComposite in="h1" in2="print" operator="arithmetic" k2="1" k3="0.06" result="h" />
    <feDiffuseLighting in="h" surfaceScale="7" diffuseConstant="1.05" lightingColor="#fff0da" result="diff">
      <feDistantLight azimuth="225" elevation="48" />
    </feDiffuseLighting>
    <feSpecularLighting in="h" surfaceScale="7" specularConstant="0.32" specularExponent="9" lightingColor="#fff7ea" result="spec">
      <feDistantLight azimuth="225" elevation="56" />
    </feSpecularLighting>
    <feComposite in="SourceGraphic" in2="diff" operator="arithmetic" k1="1.18" k2="0.12" result="lit" />
    <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn" />
    <feComposite in="lit" in2="specIn" operator="arithmetic" k2="1" k3="0.55" result="waxy" />
    <feComposite in="waxy" in2="SourceAlpha" operator="in" result="clay" />
    <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="sb" />
    <feOffset in="sb" dx="12" dy="16" result="so" />
    <feFlood floodColor="#3a1e0e" floodOpacity="0.38" />
    <feComposite in2="so" operator="in" result="shadow" />
    <feMerge><feMergeNode in="shadow" /><feMergeNode in="clay" /></feMerge>
  </filter>
);

const ClayHead: React.FC<{ C: Palette }> = ({ C }) => (
  <g>
    {/* lumpy hair cap behind */}
    {[[-30, -70, 40], [0, -92, 38], [34, -88, 32], [-48, -36, 32], [-40, 0, 24]].map(([x, y, r], i) => (
      <circle key={i} cx={x} cy={y} r={r} fill={C.hair} />
    ))}
    <circle cx={6} cy={-22} r={76} fill={C.skin} />
    <ellipse cx={-30} cy={-8} rx={15} ry={20} fill={C.skinShade} />
    {/* big nose blob */}
    <ellipse cx={82} cy={-2} rx={20} ry={17} fill={C.skin} />
    {/* fringe sausages */}
    <path d="M -40 -70 Q 0 -112 58 -80" stroke={C.hair} strokeWidth={30} strokeLinecap="round" fill="none" />
    {/* bead eye: glossy black ball */}
    <circle cx={46} cy={-28} r={12} fill="#120d0b" />
    <circle cx={42} cy={-32} r={4} fill="#ffffff" />
    <path d="M 30 -52 Q 46 -60 62 -52" stroke={C.hair} strokeWidth={9} strokeLinecap="round" fill="none" />
    {/* mouth groove */}
    <path d="M 46 30 Q 60 38 72 28" stroke="#9a4b3a" strokeWidth={6} strokeLinecap="round" fill="none" />
  </g>
);

/** Draw a pose relative to the hip so surface texture stays attached to the body. */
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

export const ClayWalk: React.FC = () => {
  const { t, step, camX, pose, zoom } = useWalkScene(STEP_FPS);
  const wob = (key: string, amp = 1.2) =>
    `translate(${((random(`wx-${key}-${step}`) - 0.5) * 2 * amp).toFixed(2)} ${((random(`wy-${key}-${step}`) - 0.5) * 2 * amp).toFixed(2)})`;
  const look: WorkerLook = {
    capsuleArms: true,
    thick: 1.25,
    head: (C) => <ClayHead C={C} />,
    piece: (k) => ({ filter: "url(#clay)", transform: wob(k, 1.1) }),
    palette: {
      skin: "#f2b48c", skinShade: "#de9b74", hair: "#5b3220",
      shirt: "#86bde4", shirtShade: "#74abd5", shirtFar: "#6c9fc8", armEdge: "#74abd5", armEdgeFar: "#5f90b8",
      cuff: "#9cccec", cuffFar: "#7fb0d6", collar: "#a6d2ef", tie: "#e2483a", tieShade: "#c63a2e", tieHi: "#00000000",
      pants: "#45558a", pantsFar: "#384675", crease: "#00000000", belt: "#2e2a2a", buckle: "#e3b54a",
      shoe: "#2e2622", shoeFar: "#241d1a", shoeLine: "#2e2622", sole: "#1e1816",
      paper: "#f6f0e2", paperAlt: "#efe7d4", paperEdge: "#e0d5bd", ink: "#cfc3a8",
    },
  };
  const hip = pose.hip;
  const local = shift(pose, { x: hip.x, y: 0 }) as Pose;
  const camT = `${wob("cam", 0.7)} translate(540 1250) scale(${zoom}) translate(-540 -1250)`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#2a1a10" }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <OfficeDefs />
        <defs>
          <ClayFilter id="clay" seed={7} />
          <ClayFilter id="clayBG" seed={3} soft={12} />
          <ClayFilter id="claySet" seed={5} region="frame" soft={14} />
          <filter id="dofFar" filterUnits="userSpaceOnUse" x={-80} y={-80} width={WIDTH + 160} height={HEIGHT + 160}><feGaussianBlur stdDeviation="7" /></filter>
          <filter id="dofMid" filterUnits="userSpaceOnUse" x={-80} y={-80} width={WIDTH + 160} height={HEIGHT + 160}><feGaussianBlur stdDeviation="3.2" /></filter>
          <filter id="dofNear" filterUnits="userSpaceOnUse" x={-80} y={-80} width={WIDTH + 160} height={HEIGHT + 160}><feGaussianBlur stdDeviation="5" /></filter>
          <radialGradient id="key" cx="0.32" cy="0.3" r="0.9">
            <stop offset="0" stopColor="#ffe6bf" stopOpacity="0.35" />
            <stop offset="0.55" stopColor="#ffb870" stopOpacity="0.05" />
            <stop offset="1" stopColor="#1c0e06" stopOpacity="0.7" />
          </radialGradient>
        </defs>

        <g transform={camT}>
          {/* far: clay wall + wall items, lens-blurred */}
          <g filter="url(#dofFar)">
            <g filter="url(#claySet)">
              <rect x={-80} y={-80} width={WIDTH + 160} height={WALL_BASE + 80} fill="#e7c9a0" />
              <rect x={-80} y={-80} width={WIDTH + 160} height={250} fill="#d9b48a" />
            </g>
            {WALL_ITEMS.map((it) => {
              const x = wallX(it.wx, camX);
              if (x < -400 || x > WIDTH + 400) return null;
              return (
                <g key={it.key} transform={`translate(${x} 0) ${wob(it.key, 1.5)}`}>
                  <g filter="url(#clayBG)">{renderWallItem(it, 0, camX, t)}</g>
                </g>
              );
            })}
          </g>
          {/* clay tabletop floor: blur grows away from the focal plane */}
          <g filter="url(#dofMid)">
            <g filter="url(#claySet)">
              <rect x={-80} y={WALL_BASE} width={WIDTH + 160} height={HEIGHT} fill="#b98a62" />
              {Array.from({ length: 14 }, (_, i) => {
                const X = Math.floor((camX - 1500) / 230) * 230 + i * 230;
                const f0 = depthFactor(WALL_BASE), f1 = depthFactor(1920);
                return <line key={i} x1={(X - camX) * f0 + 540} y1={WALL_BASE} x2={(X - camX) * f1 + 540} y2={1920}
                  stroke="#9c714d" strokeWidth={10} strokeLinecap="round" />;
              })}
            </g>
            {DESK_ITEMS.map((it) => {
              const x = deskX(it.wx, camX);
              if (x < -400 || x > WIDTH + 400) return null;
              return (
                <g key={it.key} transform={`translate(${x} 0) ${wob(it.key, 1.3)}`}>
                  <g filter="url(#clayBG)">{renderDeskItem(it, 0, t)}</g>
                </g>
              );
            })}
          </g>
          {/* the clay worker, in focus */}
          <g transform={`translate(${WIDTH / 2 - camX + hip.x} 0)`}>
            <Worker pose={local} t={t} shadow={false} look={look} />
          </g>
          <g transform={`translate(${WIDTH / 2 - camX} 0) ${wob("sheet", 1.4)}`}>
            <g filter="url(#clay)"><FlyingSheet t={t} /></g>
          </g>
        </g>
        {/* near floor edge out of focus (macro lens) */}
        <g filter="url(#dofNear)" opacity={0.9}>
          <rect x={-80} y={1800} width={WIDTH + 160} height={200} fill="#a77a54" opacity={0.55} />
        </g>
        {/* warm studio key light + falloff */}
        <rect width={WIDTH} height={HEIGHT} fill="url(#key)" />
      </svg>
    </AbsoluteFill>
  );
};
