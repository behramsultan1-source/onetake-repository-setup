import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { DeskLayer, OfficeDefs, WallLayer } from "./Office";
import { Worker } from "./Worker";
import { FlyingSheet } from "./Sheet";
import { BREAK_T, HEIGHT, REFORM_T, SLIP_T, WIDTH, hipX, poseAt, smooth } from "./walk";
import { HoloDefs, flickerAt, glitchAt } from "./holo/effects";
import { FloorFx, GridFloor, Projector, Scanlines } from "./holo/Stage";
import { SheetParticles } from "./holo/Particles";
import { Hud, Labels } from "./holo/Labels";

// Same walk, same camera, same office geometry as OfficeWalk — re-lit as a
// hologram. Every layer is composited additively (plus-lighter) on black.
const SCREEN_HIP_X = 500;

export const HologramWalk: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const camX = hipX(t) + (WIDTH / 2 - SCREEN_HIP_X);
  const pose = poseAt(t);
  const zoom = 1 + 0.035 * smooth(frame / (durationInFrames - 1));
  const shatter = frame >= BREAK_T * fps - 1 && frame < BREAK_T * fps + 5;
  const glitch = glitchAt(frame, shatter);
  const flicker = flickerAt(t, frame, glitch);
  // the top sheet is missing from the slip until the particles have rebuilt it
  const topOpacity = t < SLIP_T ? 1 : smooth((t - (REFORM_T - 0.15)) / 0.25);
  // the slipped sheet flickers out just before it shatters
  const sheetUntil = BREAK_T;
  const world = `translate(${WIDTH / 2 - camX} 0)`;
  const jitter = glitch.on ? glitch.split * 0.6 : 0;

  const worker = <Worker pose={pose} t={t} shadow={false} topOpacity={topOpacity} />;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <OfficeDefs />
        <HoloDefs t={t} frame={frame} glitch={glitch} />
        <rect width={WIDTH} height={HEIGHT} fill="#000" />
        <Projector t={t} />
        {/* the projected volume: soft-edged, flickering, occasionally glitching */}
        <g mask="url(#volX)">
          <g mask="url(#volY)">
            <g opacity={flicker} filter={glitch.on ? "url(#glitch)" : undefined}>
              <g transform={`translate(540 1250) scale(${zoom}) translate(-540 -1250)`}>
                <g className="add" filter="url(#holo)" opacity={0.5}>
                  <WallLayer camX={camX} t={t} bare />
                </g>
                <g className="add"><GridFloor camX={camX} /></g>
                <g className="add" filter="url(#holo)" opacity={0.72}>
                  <DeskLayer camX={camX} t={t} />
                </g>
                <g className="add wire" opacity={0.12}>
                  <WallLayer camX={camX} t={t} bare />
                  <DeskLayer camX={camX} t={t} />
                </g>
                <g className="add" filter="url(#softGlow)"><g transform={world}><FloorFx t={t} hipX={pose.hip.x} /></g></g>
                {/* worker: holo body, mesh clipped to his silhouette, wireframe on top */}
                <g className="add" filter="url(#holo)">
                  <g transform={world}>
                    {worker}
                    <g opacity={t > sheetUntil - 0.1 ? (Math.floor(frame / 2) % 2 ? 0.25 : 1) : 1}>
                      <FlyingSheet t={t} until={sheetUntil} />
                    </g>
                  </g>
                </g>
                <mask id="bodyMask" maskUnits="userSpaceOnUse" x={-200} y={-200} width={WIDTH + 400} height={HEIGHT + 400}>
                  <g className="maskWhite" transform={world}>{worker}</g>
                </mask>
                <rect className="add" x={-200} y={0} width={WIDTH + 400} height={HEIGHT} fill="url(#mesh)"
                  mask="url(#bodyMask)" opacity={0.16} />
                <g className="add wire" opacity={0.32} transform={`translate(${jitter} 0)`}>
                  <g transform={world}>{worker}<FlyingSheet t={t} until={sheetUntil} /></g>
                </g>
                <g className="add" filter="url(#softGlow)"><g transform={world}><SheetParticles t={t} /></g></g>
                <g className="add" filter="url(#softGlow)"><g transform={world}><Labels t={t} /></g></g>
              </g>
            </g>
          </g>
        </g>
        <Scanlines t={t} />
        <Hud t={t} frame={frame} />
        <defs>
          <radialGradient id="vig" cx="0.5" cy="0.55" r="0.75">
            <stop offset="0.55" stopColor="#000" stopOpacity={0} />
            <stop offset="1" stopColor="#000" stopOpacity={0.6} />
          </radialGradient>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill="url(#vig)" />
      </svg>
    </AbsoluteFill>
  );
};
