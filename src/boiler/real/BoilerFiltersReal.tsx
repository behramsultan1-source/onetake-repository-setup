import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { RealCompare, RealCta, RealFilter, RealHeat, RealHook, RealProblem } from "./Scenes";
import { SCENES, SceneId } from "../timeline";
import { ProgressBar, Subtitles } from "../ui";

const RENDER: Record<SceneId, React.FC> = {
  hook: RealHook,
  problem: RealProblem,
  mesh: () => <RealFilter id="mesh" />,
  self: () => <RealFilter id="self" />,
  mag: () => <RealFilter id="mag" />,
  sand: () => <RealFilter id="sand" />,
  heat: RealHeat,
  compare: RealCompare,
  cta: RealCta,
};

/** Same story, timing, colours and subtitles as BoilerFilters — realistic materials, 3D camera, 60 fps. */
export const BoilerFiltersReal: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#06101f" }}>
    {SCENES.map((s) => {
      const C = RENDER[s.id];
      return (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}>
          <C />
        </Sequence>
      );
    })}
    <Subtitles />
    <ProgressBar />
    <Audio src={staticFile("voice.wav")} volume={1} />
    <Audio src={staticFile("boiler-sfx.wav")} volume={0.32} />
  </AbsoluteFill>
);
