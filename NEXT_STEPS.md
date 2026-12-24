# Next steps

Where Porcupine Pen stands, and what's open. Newest decisions at the top of each section.

## Done so far

- Classic (1 per pen) and Twins (2 per pen: porcupine + porcupette) modes
- 25,600 bundled levels: 1000 per size and difficulty, Classic 5×5–10×10, Twins 9×9 and 10×10
  (except Twins 10×10 easy and medium: 300 each so far), plus the retired Twins 8×8
  (only two solutions exist on that board)
- Explained hints: first tap shows *why* (spotlight on the pen/row/column), second tap applies it
- Hints name their technique: Last spot, No room, Fence, Follow-through
- Levels open one after the other; Endless opens after 100 levels of a size and difficulty
- Porcupine Academy: seven interactive lessons, linked from hints
- Shaded × tiles
- Daily Classic 7×7 and Daily Twins 9×9 (both medium), 🔥 streak (either daily keeps it)
- Endless with Easy / Medium / Hard (Classic 5–9, Twins 9)
- Undo/redo, clear, hints, Auto-X, timer, best times, progress saving
- Themes: Meadow, Ocean, Night, Contrast (high contrast, thicker pen borders)
- Full pens glow (firmer haptic); porcupines hop one by one on a win before the win card opens
- Porcupine character: puffs up on a conflict, dozes after 20 s without a move, cheers on a win
- Win card: "Challenge me" (next difficulty, then size) and "Back to menu"
- Home: illustrated daily cards, 7-day streak strip, pen-coloured level tiles
- Share a daily result as spoiler-free text (win card and home); hints are counted per game
- Streak freeze: one missed day per week is covered (❄️ in the streak strip)
- Daily calendar: play past dailies (they don't count for the streak)
- Settings: "Double-tap to place" and "Pen patterns" (textures for colourblind players)
- CI: type check + lint + tests on every PR; EAS Update to `preview` after merge

## Needs checking on a real phone

These couldn't be tested in the browser:

- [ ] **iOS edge swipe:** dragging across the board from the left edge should mark cells, not
      go back to Home. (`gestureEnabled: false` on `play/[id]`.) Android's system back gesture
      can't be disabled the same way; check whether it interferes there.
- [ ] **Endless generation time:** Twins 9×9 Hard took ~0.5 s on a Mac; the phone may be 2–4×
      slower. If the "Preparing your puzzle…" spinner feels long, options: drop 9×9 Hard from
      Endless, or pre-generate a pool of endless puzzles.
- [ ] **Haptics** on placing a porcupine and on solving.
- [ ] **Difficulty feel:** do Easy / Medium / Hard match how hard levels actually feel? The
      thresholds are in `difficultyOf` in `src/core/grader.ts`. Changing them invalidates the
      bundled pool's labels and changes daily/endless layouts (see CLAUDE.md).
- [ ] **Shaded × tiles:** all crossed-out cells share one light overlay (no shadow, after feedback).
      Clear enough in every theme on a real screen?
- [ ] **Explained hints:** do the texts make sense, is the spotlight clear in all themes?
- [ ] **Pen glow and win animation:** smooth on the phone, also on 10×10? With the system's
      "Reduce Motion" on, both should be skipped.
- [ ] **Share sheet:** opens from the win card and from Home, on iOS and Android?
- [ ] **Double-tap to place:** is 300 ms the right speed? (`DOUBLE_TAP_MS` in `useGameSession.ts`)
- [ ] **Pen patterns** (softened after feedback): clear but not distracting on small 10×10 cells?
- [ ] **Optional:** run `npm run validate-pool` in CI too (needs a workflow change; ~1 min).

## Roadmap (not started)

Goal: be the puzzle app that **teaches the logic**, **feels great to play** and is **fun to
share**, where competitors (Queens, Star Battle apps) are mostly a bare grid.

Tags: **[Go]** = pure JS, works in Expo Go. **[Build]** = needs a development/store build or a
backend, so it's outside the current Expo Go workflow. Size: S / M / L.

**Suggested next:** 2.6 Pre-computed dailies (before other people start playing).

### 1. Teaching (our main edge)

Explained hints already exist (`core/explain.ts`, `components/Game/hintText.ts`); build on them.

- [x] **1.1 Named techniques** [Go, S]. Give each hint type a friendly name and show it in the
      hint ("Fence: these 2 pens…"), e.g. *Last spot* (forced), *No room* (would block),
      *Fence* (pigeonhole), *Follow-through* (chain).
- [x] **1.2 Porcupine Academy** [Go, M]. Seven lessons: the basics, Last spot, No room, Fence, Big fence,
      Follow-through and Twins (`core/academy.ts`). Hints link to the matching lesson. Possible later:
      practice puzzles per trick, a reward for finishing all lessons.
- [ ] **1.3 Technique tags on levels** [Go, S–M]. "Hard · needs Fence ×2" on the level and
      win screens. The grader already counts these (`analysePuzzle` in `core/grader.ts`); for
      bundled levels compute on demand, don't change the pool.
- [ ] **1.4 Replay after a win** [Go, M]. Show the 2–3 key deductions that cracked the puzzle,
      step through them on the board.

### 2. Daily & sharing (growth)

- [x] **2.1 Spoiler-free share card** [Go, S]. Wordle-style text via the built-in `Share` API:
      `🦔 Porcupine Pen #142 · 1:37 · no hints 🔥12`. Needs a hints-used flag per game.
- [x] **2.2 Streak freeze** [Go, S]. One missed day per week is forgiven. Change
      `core/streak.ts` + tests. (Done without storing anything: freezes follow from the solved days.)
- [x] **2.3 Daily calendar / archive** [Go, M]. Month view of solved dailies; play missed days.
      Daily ids are already date-based, so past dailies rebuild for free.
- [x] **2.4 Streak rewards** [Go, S]. Scarf at 7, Blossom theme at 30, crown at 100 days (best streak).
- [ ] **2.5 Friend leaderboards** [Build, L]. Compare daily times via share codes; needs a backend.
- [ ] **2.6 Pre-computed dailies** [Go, M]. Ship every daily (Classic and Twins) as ready-made data, so everyone
      has the same puzzle on the same day. Today each phone generates it from the date: that matches only
      while all phones run the same generator, so an update to it (or an old app version) could
      change a day's puzzle. Also opens dailies instantly.
      - Script like `generate-pool`: a few years ahead, append-only, in the pool's encoding.
      - Days already published (from `FIRST_DAILY`) must keep exactly their current puzzles.
      - Past the last bundled day, fall back to today's generator; a test should warn well before that.

### 3. Feel & polish

- [x] **3.1 Pen complete** [Go, S]. When a pen gets its porcupine(s), it gently fills/glows,
      with a light haptic.
- [x] **3.2 Win animation** [Go, M]. Porcupines pop up across the board one by one, then the
      win modal. Use `react-native-reanimated` only if it's in Expo Go's bundled modules,
      otherwise the built-in `Animated` API.
- [x] **3.3 Porcupine character** [Go, M]. Quills puff up on a conflict, it dozes when idle,
      cheers on a win. Doubles as the app's mascot/brand.
- [x] **3.4 Sound** [Go, S–M]. Soft place/mark/pen/win sounds with a settings toggle (`expo-audio`,
      included in Expo Go; clips made by `scripts/generate-sounds.ts`).
- [x] **3.5 "Double-tap to place" control mode** [Go, S] (from the original spec).

### 4. Accessibility

- [x] **4.1 Pen patterns** [Go, M]. Optional texture/pattern per pen (dots, stripes…) so pens
      don't rely on colour alone. Big win for colourblind players; competitors lack it.
- [x] **4.2 High-contrast theme** [Go, S]. Thicker pen borders, strong colours.
- [ ] **4.3 Pinch-to-zoom on 10×10** [Go, M]. Bigger touch targets on small phones.
- [ ] **4.4 Screen-reader pass** [Go, S]. Cells already have labels; check VoiceOver/TalkBack flow.

### 5. New content & modes

- [ ] **5.1 Rocks** [Go, M]. Blocked cells that can't hold a porcupine.
- [ ] **5.2 Burrows** [Go, L]. A pen made of two separate areas joined by a "tunnel".
- [ ] **5.3 Weekly special** [Go, M]. One big puzzle (12×12+) per week, the same for everyone.
      Too slow to generate on the phone, so pre-generate a year's worth into the bundle.
- [ ] **5.4 Fill Twins 10×10 easy and medium to 1000** [Go, S]. Just run `npm run generate-pool`
      on a computer (a few hours; append-only, existing levels keep their numbers), then
      `npm run validate-pool` and open a PR.

New modes plug into the rule list in `core/validator.ts`; the grader/generator need matching
support before they can produce levels.

### 6. Progress & stats

- [x] **6.1 Statistics screen** [Go, M]. Solved per mode/size/difficulty, best and average
      times, hint-free solves.
- [ ] **6.2 Achievements** [Go, M]. "100 hard levels", "a week of hint-free dailies", etc.

### 7. Launch & business

- [ ] **7.1 Store build** [Build, M]. Own app via EAS Build + submit (still no custom native
      code). `expo-audio` then needs its config plugin with `microphonePermission: false`,
      `recordAudioAndroid: false` and `enableBackgroundPlayback: false`. Note: progress saved in Expo Go won't carry over to the store app.
- [ ] **7.2 Cloud backup / sync of progress** [Build, L]. Needs accounts and a backend
      (e.g. Supabase or Firebase); today progress lives only in AsyncStorage on the phone.
- [ ] **7.3 Light analytics** [Build, M]. Where players quit and how long levels take, to tune
      difficulty thresholds (careful: changing them affects the pool, see CLAUDE.md).
- [ ] **7.4 Fair monetization** [Build, M]. Everything core free, offline, no login, no
      energy timers; one-time unlock for extra themes, the full daily archive and Academy extras.
