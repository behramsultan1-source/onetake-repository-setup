import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Office } from "./Office";
import { Worker } from "./Worker";
import { FlyingSheet } from "./Sheet";
import { HEIGHT, WIDTH, hipX, poseAt, smooth } from "./walk";

// The camera is locked to the hip's (constant-velocity) world x, so tracking is
// perfectly smooth; the worker sits a little left of centre so the sheet has
// room to trail off behind him. A very slow push-in adds life without sliding,
// since it scales every layer together.
const SCREEN_HIP_X = 500;

export const OfficeWalk: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const camX = hipX(t) + (WIDTH / 2 - SCREEN_HIP_X);
  const pose = poseAt(t);
  const zoom = 1 + 0.035 * smooth(frame / (durationInFrames - 1));
  return (
    <AbsoluteFill style={{ backgroundColor: "#e9e4da" }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <g transform={`translate(540 1250) scale(${zoom}) translate(-540 -1250)`}>
          <Office camX={camX} t={t} />
          <g transform={`translate(${WIDTH / 2 - camX} 0)`}>
            <Worker pose={pose} t={t} />
            <FlyingSheet t={t} />
          </g>
        </g>
        <defs>
          <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.6" stopColor="#000" stopOpacity={0} />
            <stop offset="1" stopColor="#000" stopOpacity={0.28} />
          </radialGradient>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill="url(#vignette)" />
      </svg>
    </AbsoluteFill>
  );
};
