# onetake-repository-setup

Remotion projects made in one session: a boiler-filter explainer video for **heat_uz**, and an office-walk animation in eleven styles.

## Boiler filters explainer (heat_uz)

A vertical (1080×1920, 60 fps) Uzbek explainer about why boiler filters help: mesh, self-cleaning, magnetic, sand and anti-scale filters, with karaoke subtitles, hooks, sound effects and the heat_uz brand at the start and end. Scenes, subtitles and effects are timed to a voice-over.

| Composition | What it is |
|---|---|
| `BoilerFiltersReal` | Realistic version (glass pipes, brass and chrome filters, boiler with a face on its display, 3D camera) with the voice-over |
| `BoilerFilters` | First, cartoon version on the same timeline |

```bash
npm install
npm run sfx                                  # writes public/boiler-sfx.wav (music + effects)
# put the voice-over at public/voice.wav (not in the repo)
npx remotion render BoilerFiltersReal out/heat_uz.mp4
```

- `src/boiler/timeline.ts`: scene timing, subtitles (with when the voice says each line) and the sound-effect cue sheet
- `src/boiler/real/*`: the realistic scenes, boiler, pipe and materials
- `src/boiler/*`: the cartoon version, the shared particle simulation and UI (titles, chips, subtitles, brand)
- `scripts/boiler-audio.ts`: deterministic soundtrack generator

# Office Walk — one walk, many styles

A 5-second vertical (1080×1920, 60 fps) Remotion animation of an office worker carrying a stack of
papers; at 2.7 s the top sheet slips off. Every style below is a separate composition built on the
**same** walk cycle, camera and slip timing.

| Composition | Style |
|---|---|
| `OfficeWalk` | Flat vector original |
| `OfficeWalkHologram` | Cyan hologram, fresnel rim, scanlines, glitches, projector disc; sheet shatters into particles and re-forms |
| `OfficeWalkThermal` | Heat values → ironbow LUT, sensor noise, HUD (36.8 °C crosshair, scale bar, REC) |
| `OfficeWalkBlueprint` | Self-drawing line art on blueprint paper, dimensions, gait plan, title block |
| `OfficeWalkCyberpunk` | Rainy night office, neon tubes, flickering OPEN 24/7, wet reflective floor, pink/cyan rim light, bloom |
| `OfficeWalkPaper` | Paper cut-out stop motion on 12 fps steps, rough edges, fibre, brass split pins |
| `OfficeWalkIsometric` | Pastel isometric diorama, floating icon cards, "Q4 REPORT" tag, red "!" bubble |
| `OfficeWalkAnime` | Cel shading + outlines, painted afternoon background; slip → face zoom, speed lines, sweat drop, "!?" |
| `OfficeWalkAscii` | Scene rasterised to a hidden canvas → 80-column green ASCII, CRT glow, typed command, WARN flash |
| `OfficeWalkWatercolor` | Bleeding washes with pooled edges (re-painted every 6 frames), offset pencil, deckled margin |
| `OfficeWalkClay` | Plasticine lighting with thumb-press/fingerprint bump, bead eye, 12 fps + wobble, macro depth of field |

## Run

```bash
npm install
npx remotion studio                       # preview all compositions
npx remotion render OfficeWalkAnime out/anime.mp4
scripts/render-all.sh OfficeWalk OfficeWalkClay   # render several
npm run check                             # verify the walk numerically
```

## How the walk works (`src/walk.ts`)

- One phase function drives every joint: hips, knees, ankles, shoulders, elbows, torso lean, head, tie.
- Feet are placed in **world space** (heel strike → flat → toe roll about fixed contact points), knees
  are solved with 2-bone IK, and the hip moves at exactly the speed a planted foot implies.
  `npm run check` asserts that ground-contact points move 0 px and the legs never over-reach.
- The camera is locked to the hip; the office uses perspective parallax whose walking line moves at
  exactly 1.0×, so nothing slides in any style (the isometric style maps the same plane affinely).
- Deterministic: all variation uses Remotion's seeded `random()`; stop-motion styles quantise time.

## Layout

- `src/walk.ts` — walk cycle, IK, stack, slip/particle timings
- `src/Worker.tsx` — the character; a `look` prop restyles palette, per-piece filters, head, pins
- `src/Office.tsx` — office layers and item geometry
- `src/Sheet.tsx` — closed-form falling-leaf flight of the slipped sheet
- `src/HologramWalk.tsx`, `src/holo/*` — hologram style
- `src/styles/*` — the other styles
