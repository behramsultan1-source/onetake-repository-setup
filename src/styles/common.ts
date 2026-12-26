import { useCurrentFrame, useVideoConfig } from "remotion";
import { WIDTH, hipX, poseAt, smooth } from "../walk";

export const SCREEN_HIP_X = 500;
export const camXAt = (t: number) => hipX(t) + (WIDTH / 2 - SCREEN_HIP_X);

/** Shared clock + camera for every style. `stepFps` quantises time (stop motion on twos = 12). */
export const useWalkScene = (stepFps?: number) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const raw = frame / fps;
  const step = stepFps ? Math.floor(raw * stepFps) : frame;
  const t = stepFps ? step / stepFps : raw;
  const camX = camXAt(t);
  return {
    frame, fps, t, step, camX,
    pose: poseAt(t),
    world: `translate(${WIDTH / 2 - camX} 0)`,
    zoom: 1 + 0.035 * smooth((t * fps) / (durationInFrames - 1)),
  };
};

export const grayHex = (v: number) => {
  const c = Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0");
  return `#${c}${c}${c}`;
};
