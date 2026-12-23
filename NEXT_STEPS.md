# Next steps

Where Porcupine Pen stands, and what's open. Newest decisions at the top of each section.

## Done so far

- Classic (1 per pen) and Twins (2 per pen: porcupine + porcupette) modes
- 25,600 bundled levels: 1000 per size and difficulty, Classic 5×5–10×10, Twins 8×8–10×10
  (except Twins 10×10 easy and medium: 300 each so far)
- Explained hints: first tap shows *why* (spotlight on the pen/row/column), second tap applies it
- Shaded × tiles
- Daily Classic 7×7 and Daily Twins 8×8 (both medium), 🔥 streak (either daily keeps it)
- Endless with Easy / Medium / Hard (Classic 5–9, Twins 8–9)
- Undo/redo, clear, hints, Auto-X, timer, best times, progress saving
- Themes: Meadow, Ocean, Night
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
- [x] **Shaded × tiles:** checked by the owner; the inner shadow looks odd. See 0.4.
- [ ] **Explained hints:** do the texts make sense, is the spotlight clear in all themes?
- [ ] **Optional:** run `npm run validate-pool` in CI too (needs a workflow change; ~1 min).

## Roadmap (not started)

Goal: be the puzzle app that **teaches the logic**, **feels great to play** and is **fun to
share**, where competitors (Queens, Star Battle apps) are mostly a bare grid.

Tags: **[Go]** = pure JS, works in Expo Go. **[Build]** = needs a development/store build or a
backend, so it's outside the current Expo Go workflow. Size: S / M / L.

**Suggested order:** section 0 first (owner feedback), then 2.1 share card + 2.2 streak
freeze, 1.1 named techniques, 3.1 + 3.2 pen-complete and win animations.

### 0. UI feedback from the owner (do first)

- [ ] **0.1 Less "AI-generated" look** [Go, M–L]. Cut down the emojis (🦔 💡 🔥 ⏱ ⚙︎ ↶ ↷ ⌫ ✓ etc.)
      and replace them with real, consistent artwork: drawn SVG icons (via `react-native-svg`,
      already installed) for the action bar, header, streak and level tiles, in the same style
      as the porcupine. Aim for one coherent visual style across Home, levels and game screens.
- [ ] **0.2 Daily challenges stand out** [Go, S–M]. Make the two daily cards more visible and
      colourful (e.g. a bold accent background or illustration, today's date, a clear
      "Play" / "Solved ✓" state) so they're the first thing you see on Home.
- [ ] **0.3 Streak wording** [Go, S]. Put encouraging text on the streak itself:
      - no streak yet: "Start your daily streak: solve today's puzzle"
      - streak running but today not solved yet: "Don't lose your 5-day streak! Solve today's puzzle"
      - solved today: "5-day streak, see you tomorrow"
      Logic is in `core/streak.ts` (`computeStreak` already returns `current` and `solvedToday`).
- [ ] **0.4 Manual × like Auto-X** [Go, S]. Drop the inner shadow on manually marked cells
      (it looks strange); style them the same way as Auto-X cells, just with a bolder ×.
      See `markShade` / `markInset` in `constants/theme.ts` and `components/Board/Cell.tsx`.

### 1. Teaching (our main edge)

Explained hints already exist (`core/explain.ts`, `components/Game/hintText.ts`); build on them.

- [ ] **1.1 Named techniques** [Go, S]. Give each hint type a friendly name and show it in the
      hint ("Fence: these 2 pens…"), e.g. *Last spot* (forced), *No room* (would block),
      *Fence* (pigeonhole), *Follow-through* (chain).
- [ ] **1.2 Porcupine Academy** [Go, M]. ~10 short interactive lessons on tiny hand-made
      boards, one per technique. Finishing lessons unlocks harder lists or shows a badge.
- [ ] **1.3 Technique tags on levels** [Go, S–M]. "Hard · needs Fence ×2" on the level and
      win screens. The grader already counts these (`analysePuzzle` in `core/grader.ts`); for
      bundled levels compute on demand, don't change the pool.
- [ ] **1.4 Replay after a win** [Go, M]. Show the 2–3 key deductions that cracked the puzzle,
      step through them on the board.

### 2. Daily & sharing (growth)

- [ ] **2.1 Spoiler-free share card** [Go, S]. Wordle-style text via the built-in `Share` API:
      `🦔 Porcupine Pen #142 · 1:37 · no hints 🔥12`. Needs a hints-used flag per game.
- [ ] **2.2 Streak freeze** [Go, S]. One missed day per week is forgiven. Change
      `core/streak.ts` + tests; store used freezes in progress (new field with default).
- [ ] **2.3 Daily calendar / archive** [Go, M]. Month view of solved dailies; play missed days.
      Daily ids are already date-based, so past dailies rebuild for free.
- [ ] **2.4 Streak rewards** [Go, S]. Unlock a theme or porcupine accessory at 7 / 30 / 100 days.
- [ ] **2.5 Friend leaderboards** [Build, L]. Compare daily times via share codes; needs a backend.

### 3. Feel & polish

- [ ] **3.1 Pen complete** [Go, S]. When a pen gets its porcupine(s), it gently fills/glows,
      with a light haptic.
- [ ] **3.2 Win animation** [Go, M]. Porcupines pop up across the board one by one, then the
      win modal. Use `react-native-reanimated` only if it's in Expo Go's bundled modules,
      otherwise the built-in `Animated` API.
- [ ] **3.3 Porcupine character** [Go, M]. Quills puff up on a conflict, it dozes when idle,
      cheers on a win. Doubles as the app's mascot/brand.
- [ ] **3.4 Sound** [Go, S–M]. Soft place/mark/win sounds with a settings toggle (`expo-audio`,
      check it's in Expo Go first).
- [ ] **3.5 "Double-tap to place" control mode** [Go, S] (from the original spec).

### 4. Accessibility

- [ ] **4.1 Pen patterns** [Go, M]. Optional texture/pattern per pen (dots, stripes…) so pens
      don't rely on colour alone. Big win for colourblind players; competitors lack it.
- [ ] **4.2 High-contrast theme** [Go, S]. Thicker pen borders, strong colours.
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

- [ ] **6.1 Statistics screen** [Go, M]. Solved per mode/size/difficulty, best and average
      times, hint-free solves.
- [ ] **6.2 Achievements** [Go, M]. "100 hard levels", "a week of hint-free dailies", etc.

### 7. Launch & business

- [ ] **7.1 Store build** [Build, M]. Own app via EAS Build + submit (still no custom native
      code). Note: progress saved in Expo Go won't carry over to the store app.
- [ ] **7.2 Cloud backup / sync of progress** [Build, L]. Needs accounts and a backend
      (e.g. Supabase or Firebase); today progress lives only in AsyncStorage on the phone.
- [ ] **7.3 Light analytics** [Build, M]. Where players quit and how long levels take, to tune
      difficulty thresholds (careful: changing them affects the pool, see CLAUDE.md).
- [ ] **7.4 Fair monetization** [Build, M]. Everything core free, offline, no login, no
      energy timers; one-time unlock for extra themes, the full daily archive and Academy extras.
