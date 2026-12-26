import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { CompareScene, CtaScene, FilterScene, HeatScene, HookScene, ProblemScene } from "./Scenes";
import { SCENES, SceneId } from "./timeline";
import { ProgressBar, Subtitles } from "./ui";

const RENDER: Record<SceneId, React.FC> = {
  hook: HookScene,
  problem: ProblemScene,
  mesh: () => <FilterScene id="mesh" />,
  self: () => <FilterScene id="self" />,
  mag: () => <FilterScene id="mag" />,
  sand: () => <FilterScene id="sand" />,
  heat: HeatScene,
  compare: CompareScene,
  cta: CtaScene,
};

export const BoilerFilters: React.FC = () => (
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
    <Audio src={staticFile("boiler-sfx.wav")} />
  </AbsoluteFill>
);
