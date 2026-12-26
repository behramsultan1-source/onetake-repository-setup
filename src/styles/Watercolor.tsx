import React from "react";
import { AbsoluteFill } from "remotion";
import { DeskLayer, OfficeDefs, WALL_BASE, WallLayer } from "../Office";
import { Worker, WorkerLook } from "../Worker";
import { FlyingSheet } from "../Sheet";
import { GROUND_Y, HEIGHT, WIDTH } from "../walk";
import { useWalkScene } from "./common";

const MARGIN = 48;
const PAPER = "#f4e8d2";

/** Watercolour wash: bleed (displacement), lift toward paper, uneven density, pooled darker rim.
 * `seed` changes every 6 frames, so the washes re-settle like separately painted frames. */
const Wash: React.FC<{ id: string; seed: number; bleed: number; region?: "frame" | "box" }> = ({ id, seed, bleed, region = "frame" }) => (
  <filter id={id} colorInterpolationFilters="sRGB"
    {...(region === "frame"
      ? { filterUnits: "userSpaceOnUse", x: -60, y: -60, width: WIDTH + 120, height: HEIGHT + 120 }
      : { x: "-20%", y: "-20%", width: "140%", height: "140%" })}>
    <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed={seed} result="n1" />
    <feDisplacementMap in="SourceGraphic" in2="n1" scale={bleed} xChannelSelector="R" yChannelSelector="G" result="bled" />
    <feGaussianBlur in="bled" stdDeviation="1.3" result="soft" />
    <feColorMatrix in="soft" type="matrix"
      values="0.76 0 0 0 0.21  0 0.76 0 0 0.19  0 0 0.76 0 0.15  0 0 0 0.95 0" result="pale" />
    <feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="3" seed={seed + 31} result="n2c" />
    {/* one grey density field (same factor for every channel => no hue noise) */}
    <feColorMatrix in="n2c" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  1 0 0 0 0" result="n2" />
    <feComposite in="pale" in2="n2" operator="arithmetic" k1="0.42" k2="0.8" result="wash" />
    <feMorphology in="bled" operator="erode" radius="5" result="er" />
    <feGaussianBlur in="er" stdDeviation="4" result="erb" />
    <feComposite in="bled" in2="erb" operator="out" result="rim" />
    <feColorMatrix in="rim" type="matrix" values="0.55 0 0 0 0  0 0.5 0 0 0  0 0 0.55 0 0  0 0 0 0.6 0" result="pool" />
    <feMerge><feMergeNode in="wash" /><feMergeNode in="pool" /></feMerge>
  </filter>
);

export const WatercolorWalk: React.FC = () => {
  const { frame, t, camX, pose, world, zoom } = useWalkScene();
  const seed = Math.floor(frame / 6) + 1; // new "painting" every 6 frames
  const look: WorkerLook = {
    capsuleArms: true,
    piece: () => ({ filter: "url(#washP)" }),
    palette: { shirt: "#dce9f4", shirtShade: "#b9cfe3", tie: "#c2423f", pants: "#4d5a78", pantsFar: "#3e4a66" },
  };
  const pencilLook: WorkerLook = { capsuleArms: true };
  const camT = `translate(540 1250) scale(${zoom}) translate(-540 -1250)`;

  const scene = (pencil: boolean) => (
    <g className={pencil ? "pencil" : undefined}>
      <g filter={pencil ? undefined : "url(#washBig)"}>
        <rect x={-60} y={-60} width={WIDTH + 120} height={WALL_BASE + 60} fill="#f0dcc0" />
        <rect x={-60} y={-60} width={WIDTH + 120} height={250} fill="#e8d3b8" />
      </g>
      <g filter={pencil ? undefined : "url(#wash)"}><WallLayer camX={camX} t={t} bare /></g>
      <g filter={pencil ? undefined : "url(#washBig)"}>
        <rect x={-60} y={WALL_BASE} width={WIDTH + 120} height={HEIGHT} fill="#c9a77f" />
        <rect x={-60} y={GROUND_Y - 6} width={WIDTH + 120} height={HEIGHT} fill="#bb966b" opacity={0.6} />
      </g>
      <g filter={pencil ? undefined : "url(#wash)"}><DeskLayer camX={camX} t={t} /></g>
      <g transform={world}>
        {!pencil && <ellipse cx={pose.hip.x + 30} cy={GROUND_Y + 4} rx={190} ry={16} fill="#7a5a3a" opacity={0.35} filter="url(#washP)" />}
        <Worker pose={pose} t={t} shadow={false} look={pencil ? pencilLook : look} />
        <g filter={pencil ? undefined : "url(#washP)"}><FlyingSheet t={t} /></g>
      </g>
    </g>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <OfficeDefs />
        <defs>
          <style>{`.pencil * { fill: none !important; stroke: #4f463f !important; stroke-width: 1.4px !important; stroke-dasharray: none !important; }`}</style>
          <Wash id="wash" seed={seed} bleed={16} />
          <Wash id="washBig" seed={seed + 7} bleed={24} />
          <Wash id="washP" seed={seed + 13} bleed={9} region="box" />
          <filter id="pencilJit" filterUnits="userSpaceOnUse" x={-60} y={-60} width={WIDTH + 120} height={HEIGHT + 120}>
            <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed={seed + 3} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="grain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="9" result="f" />
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="2" result="c" />
            <feComposite in="f" in2="c" operator="arithmetic" k2="0.6" k3="0.5" result="m" />
            <feColorMatrix in="m" type="matrix" values="0.33 0.33 0.33 0 0.05  0.33 0.33 0.33 0 0.03  0.33 0.33 0.33 0 0  0 0 0 0 1" />
          </filter>
          <filter id="deckle" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed={seed + 50} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <mask id="painted" maskUnits="userSpaceOnUse" x={0} y={0} width={WIDTH} height={HEIGHT}>
            <rect x={MARGIN + 10} y={MARGIN + 10} width={WIDTH - 2 * MARGIN - 20} height={HEIGHT - 2 * MARGIN - 20} fill="#fff" filter="url(#deckle)" />
          </mask>
        </defs>

        {/* warm paper + white margin */}
        <rect width={WIDTH} height={HEIGHT} fill="#fffdf8" />
        <rect x={MARGIN} y={MARGIN} width={WIDTH - 2 * MARGIN} height={HEIGHT - 2 * MARGIN} fill={PAPER} />
        <g mask="url(#painted)">
          <g transform={camT}>{scene(false)}</g>
          {/* loose pencil underdrawing, a few px off the colour */}
          <g filter="url(#pencilJit)" opacity={0.55}>
            <g transform={`translate(5 -4) ${camT}`}>{scene(true)}</g>
          </g>
        </g>
        {/* paper grain over everything */}
        <rect width={WIDTH} height={HEIGHT} filter="url(#grain)" style={{ mixBlendMode: "multiply" }} opacity={0.22} />
        <text x={WIDTH - MARGIN - 6} y={HEIGHT - 16} textAnchor="end" fontFamily="'DejaVu Serif',serif" fontStyle="italic" fontSize={20} fill="#8a7a66">office walk · nov. 2026</text>
      </svg>
    </AbsoluteFill>
  );
};
