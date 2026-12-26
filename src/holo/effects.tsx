import React from "react";
import { random } from "remotion";
import { HEIGHT, WIDTH } from "../walk";

export const CYAN = "#5ff6ff";
export const CYAN_HI = "#c9feff";
export const WARN = "#ff7ab8";
export const MONO = "'JetBrains Mono','DejaVu Sans Mono','Consolas',monospace";

// Filter regions are in user space (the hologram's screen frame), with margin
// so glows are not clipped at the frame edge.
const REGION = { filterUnits: "userSpaceOnUse", x: -60, y: -60, width: WIDTH + 120, height: HEIGHT + 120 } as const;

/**
 * The "holo" filter turns any flat-coloured drawing into light:
 *  - fill:    luminance -> faint translucent cyan body
 *  - edges:   Laplacian of luminance -> thin bright lines at every colour change
 *  - fresnel: a band that is brightest at the silhouette and fades inward
 *  - glow:    blurred edges + fresnel
 * Each layer using it is then composited with additive blending (plus-lighter).
 */
export const HoloDefs: React.FC<{ t: number; frame: number; glitch: Glitch }> = ({ t, frame, glitch }) => (
  <defs>
    <style>{`
      .wire * { fill: none !important; stroke: ${CYAN} !important; stroke-width: 1.1px !important; }
      .maskWhite * { fill: #fff !important; stroke: #fff !important; }
      .add { mix-blend-mode: plus-lighter; }
    `}</style>
    <filter id="holo" {...REGION} colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix"
        values="0 0 0 0 0.30  0 0 0 0 0.95  0 0 0 0 1  0.10 0.22 0.05 0.05 0" result="fill" />
      <feColorMatrix in="SourceGraphic" type="matrix"
        values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 0 1" result="lum" />
      <feConvolveMatrix in="lum" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true" result="lap" />
      <feColorMatrix in="lap" type="matrix"
        values="0 0 0 0 0.75  0 0 0 0 1  0 0 0 0 1  2.4 0 0 0 0" result="edges" />
      <feMorphology in="SourceAlpha" operator="erode" radius="7" result="er" />
      <feGaussianBlur in="er" stdDeviation="7" result="erb" />
      <feComposite in="SourceAlpha" in2="erb" operator="arithmetic" k2="1" k3="-1" result="band" />
      <feFlood floodColor={CYAN} floodOpacity="0.85" />
      <feComposite in2="band" operator="in" result="fres" />
      <feMerge result="lines"><feMergeNode in="fres" /><feMergeNode in="edges" /></feMerge>
      <feGaussianBlur in="lines" stdDeviation="6" result="glow" />
      <feMerge>
        <feMergeNode in="fill" /><feMergeNode in="glow" /><feMergeNode in="fres" /><feMergeNode in="edges" />
      </feMerge>
    </filter>
    <filter id="softGlow" {...REGION} colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="bigGlow" {...REGION}>
      <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    {glitch.on && (
      // horizontal slice displacement + chromatic ghost; seed changes per burst
      <filter id="glitch" {...REGION} colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0 0.03" numOctaves="1" seed={glitch.seed} result="n" />
        <feComponentTransfer in="n" result="q">
          <feFuncR type="discrete" tableValues="0.5 0.5 0.2 0.5 0.85 0.5 0.5 0.3 0.5 0.7" />
          <feFuncG type="table" tableValues="0.5 0.5" />
          <feFuncA type="table" tableValues="1 1" />
        </feComponentTransfer>
        <feDisplacementMap in="SourceGraphic" in2="q" scale={glitch.amount} xChannelSelector="R" yChannelSelector="G" result="d" />
        <feOffset in="d" dx={glitch.split} result="o" />
        <feColorMatrix in="o" type="matrix" values="1 0 0 0 0.5  0 0.2 0 0 0  0 0 1 0 0.3  0 0 0 0.45 0" result="ghost" />
        <feMerge><feMergeNode in="ghost" /><feMergeNode in="d" /></feMerge>
      </filter>
    )}
    <pattern id="scan" width="6" height="6" patternUnits="userSpaceOnUse"
      patternTransform={`translate(0 ${(t * 30) % 6})`}>
      <rect width="6" height="2.2" fill="#000" opacity="0.55" />
    </pattern>
    <pattern id="mesh" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
      <path d="M 0 0 L 22 0 M 0 0 L 0 22 M 0 0 L 22 22" stroke={CYAN} strokeWidth="1" fill="none" />
    </pattern>
    <linearGradient id="fadeX" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#000" /><stop offset="0.07" stopColor="#fff" />
      <stop offset="0.93" stopColor="#fff" /><stop offset="1" stopColor="#000" />
    </linearGradient>
    <linearGradient id="fadeY" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#000" /><stop offset="0.12" stopColor="#fff" />
      <stop offset="0.86" stopColor="#fff" /><stop offset="0.9" stopColor="#000" />
    </linearGradient>
    <mask id="volX" maskUnits="userSpaceOnUse" x={0} y={0} width={WIDTH} height={HEIGHT}>
      <rect width={WIDTH} height={HEIGHT} fill="url(#fadeX)" />
    </mask>
    <mask id="volY" maskUnits="userSpaceOnUse" x={0} y={0} width={WIDTH} height={HEIGHT}>
      <rect width={WIDTH} height={HEIGHT} fill="url(#fadeY)" />
    </mask>
    <linearGradient id="band" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
      <stop offset="1" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
    <text display="none">{frame}</text>
  </defs>
);

export type Glitch = { on: boolean; seed: number; amount: number; split: number; dip: number };

/** Deterministic glitch schedule: short bursts in ~5-frame buckets, plus one at the shatter. */
export const glitchAt = (frame: number, forced: boolean): Glitch => {
  const bucket = Math.floor(frame / 5);
  const r = random(`glitch-${bucket}`);
  const on = forced || r < 0.08;
  return {
    on,
    seed: bucket + 1,
    amount: on ? 18 + 46 * random(`glitch-amt-${bucket}`) * (forced ? 1.4 : 1) : 0,
    split: on ? 4 + 6 * random(`glitch-split-${bucket}`) : 0,
    dip: on ? 0.18 : 0,
  };
};

/** Overall hologram brightness: subtle shimmer plus rare single-frame dropouts. */
export const flickerAt = (t: number, frame: number, g: Glitch) => {
  const shimmer = 0.94 + 0.035 * Math.sin(t * 41) + 0.025 * Math.sin(t * 103 + 1);
  const drop = random(`drop-${frame}`) < 0.025 ? 0.72 : 1;
  return shimmer * drop - g.dip;
};
