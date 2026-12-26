import React from "react";
import { Composition } from "remotion";
import { OfficeWalk } from "./OfficeWalk";
import { HologramWalk } from "./HologramWalk";
import { ThermalWalk } from "./styles/Thermal";
import { BlueprintWalk } from "./styles/Blueprint";
import { CyberpunkWalk } from "./styles/Cyberpunk";
import { PaperWalk } from "./styles/Paper";
import { IsometricWalk } from "./styles/Isometric";
import { AnimeWalk } from "./styles/Anime";
import { AsciiWalk } from "./styles/Ascii";
import { WatercolorWalk } from "./styles/Watercolor";
import { ClayWalk } from "./styles/Clay";
import { BoilerFilters } from "./boiler/BoilerFilters";
import { BoilerFiltersReal } from "./boiler/real/BoilerFiltersReal";
import * as BF from "./boiler/timeline";
import { DURATION_S, FPS, HEIGHT, WIDTH } from "./walk";

const STYLES: [string, React.FC][] = [
  ["OfficeWalk", OfficeWalk],
  ["OfficeWalkHologram", HologramWalk],
  ["OfficeWalkThermal", ThermalWalk],
  ["OfficeWalkBlueprint", BlueprintWalk],
  ["OfficeWalkCyberpunk", CyberpunkWalk],
  ["OfficeWalkPaper", PaperWalk],
  ["OfficeWalkIsometric", IsometricWalk],
  ["OfficeWalkAnime", AnimeWalk],
  ["OfficeWalkAscii", AsciiWalk],
  ["OfficeWalkWatercolor", WatercolorWalk],
  ["OfficeWalkClay", ClayWalk],
];

export const RemotionRoot: React.FC = () => (
  <>
    {STYLES.map(([id, C]) => (
      <Composition key={id} id={id} component={C} durationInFrames={DURATION_S * FPS}
        fps={FPS} width={WIDTH} height={HEIGHT} />
    ))}
    <Composition id="BoilerFilters" component={BoilerFilters} durationInFrames={BF.TOTAL}
      fps={BF.FPS} width={BF.W} height={BF.H} />
    <Composition id="BoilerFiltersReal" component={BoilerFiltersReal} durationInFrames={BF.TOTAL}
      fps={BF.FPS} width={BF.W} height={BF.H} />
  </>
);
