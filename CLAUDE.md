# Porcupine Pen

A mobile logic puzzle (Expo / React Native, TypeScript). Place porcupines so every
row, column and coloured pen holds its quota and none touch, not even diagonally.
**Classic** = 1 per row/column/pen, **Twins** = 2 (a porcupine and its porcupette).

The Expo app lives in `porcupine-pen/`; run all commands there. The owner's rules
for this project are imported below. They take precedence over anything else here.

@porcupine-pen/CLAUDE.md
@porcupine-pen/AGENTS.md

Note: `porcupine-pen/CLAUDE.md` mentions an `app/` directory; routes are in `porcupine-pen/src/app/` (as `AGENTS.md` says).

## How work gets delivered

The owner works **from a phone only** and tests in **Expo Go**. They don't run anything locally.

1. Work on a branch, never commit directly to `main`.
2. Before opening a PR, run `npm run check` (type check + lint + tests) and fix what you broke.
3. Open a PR with a short, phone-friendly description: what changed, **how to test in
   Expo Go** (which screen, what to expect), and confirm no native/prebuild dependencies.
4. The owner reviews and merges from the GitHub app.
5. `.github/workflows/eas-update.yml` runs the same checks on every PR (red ✗ = don't merge)
   and, after a merge to `main`, publishes an EAS Update to the `preview` branch, which
   the owner opens in Expo Go. Don't edit that workflow or `eas.json` unless asked.

## Commands (in `porcupine-pen/`)

| Command | What it does |
|---|---|
| `npm ci` | install exact dependencies |
| `npm run check` | type check, lint and tests; run before every PR |
| `npm test` | unit tests (`tests/*.test.ts`, Node's test runner + tsx, ~2 s) |
| `npm run generate-packs` | regenerate `src/core/packData.ts` (~2 min, see below) |
| `npx expo install <pkg>` | add a dependency (never plain `npm install`); must be Expo Go-compatible |
| `npx expo start --web` | run in a browser to check UI (also regenerates typed-route types) |

## Code map (`porcupine-pen/src/`)

- `core/`: the game engine. **Pure TypeScript, no React/React Native imports.** All unit-tested.
  - `types.ts`: `LevelDefinition` (size, `quota` 1|2, `regions` = pen id per cell), `Board`, `Puzzle`.
  - `validator.ts`: rules as a list of `Rule` objects (row/column/pen quota, adjacency).
  - `solver.ts`: backtracking solution counter (`solve(puzzle, 2)` → is it unique?).
  - `grader.ts`: human-style logic solver that grades **easy/medium/hard**; returns null
    if a puzzle needs guessing (such puzzles are rejected). Classic and Twins have separate scales.
  - `generator.ts`: seeded generator (Mulberry32); builds pens around a random solution, then
    "repairs" until the solution is unique; optional target difficulty.
  - `levelRegistry.ts`: **every level is a string id** and is rebuilt from it:
    `classic-6-12` (pack level), `twins-9-3`, `daily-YYYY-MM-DD`, `daily-twins-YYYY-MM-DD`,
    `endless-<mode>-<size>-<difficulty>-<seed>`. Old ids (`starter-5`, `endless-6-123`) still work.
  - `packs.ts` + `packData.ts`: 30 levels per size (10 easy, 10 medium, 10 hard). Classic 5–10, Twins 8–10.
  - `assist.ts`: Auto-X (derived from placed porcupines, never stored) and hints.
  - `streak.ts`: daily streak (a day counts if either daily was solved).
- `store/`: `gameStore.ts` (pure reducer: board, undo/redo, timer, hints, win),
  `useGameSession.ts` (one level on screen), `ProgressContext.tsx` (all saved progress, debounced saves).
- `services/`: `storage.ts` (progress model, validation of saved JSON, id migration; pure),
  `deviceStorage.ts` (AsyncStorage binding), `haptics.ts`.
- `constants/theme.ts`: themes **Meadow / Ocean / Night**. Components get colours via
  `makeStyles((theme) => …)` / `useTheme()`. Never hard-code colours.
- `components/`: `Board/` (Grid draws pen borders as an overlay of bars so corners join
  cleanly; memoized `Cell`), `Game/GameScreen.tsx`, `Controls/ActionBar.tsx`, `UI/*`.
- `app/` (Expo Router): `index.tsx` Home, `levels/[pack].tsx`, `play/[id].tsx`. The game
  screen has iOS swipe-back disabled (`gestureEnabled: false` in `_layout.tsx`) so board
  drags don't navigate away.

## Things that are easy to break

- **Determinism.** Daily puzzles and saved endless puzzles are rebuilt from their id. Any change
  to the generator, solver order, PRNG or grader thresholds can change those layouts.
  `tests/levels.test.ts` pins reference layouts; if they fail, the change alters existing
  puzzles. Only update the references deliberately.
- **Pack data.** `packData.ts` is generated; don't hand-edit it. After changing the grader or
  generator, run `npm run generate-packs` and `npm test`. Changing pack layouts changes levels
  players may have half-finished (saved boards are dropped if the size differs).
- **Performance.** Generation runs on the phone for daily/endless levels. 10×10 takes seconds,
  so it is pack-only; Endless offers Classic 5–9 and Twins 8–9. The play screen shows a
  spinner while generating. Keep it that way.
- **Saved data.** `services/storage.ts` parses stored JSON defensively and migrates old ids.
  Add new fields with defaults; never assume the old shape.
- **Typed routes.** After adding a route, `tsc` may complain until `npx expo start` regenerates
  `.expo/types` (git-ignored). CI has no generated types and still passes.

## Status

See `NEXT_STEPS.md` for open items and ideas.
