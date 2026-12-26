# Next steps

Where No Plus One (first called Porcupine Pen, then Hedge & Hog) stands, and what's open. Newest decisions at the top of each section.

## Done so far

- Practice for the tricks a player needs hints for, a Sunday Underpass with its own calendar stamp, a daily reminder at a chosen time,
  and Relaxed (no timer or best times).
- Every character has its own celebration move, on the board and on the win card, which shows a different squad member from win to win.
- Grown-up look: all twelve characters redrawn with one outline and hard light, backgrounds with gradients and faint drawings, flat minimal buttons and cards.
  New themes Neon (now open from the start), Noir, Toxic and Sunset.
- New theme: No Plus One. Loners on turfs instead of hedgehogs in gardens, a squad that grows from one character to twelve through achievements,
  Street and Neon looks. Twins is now Plus One, Burrows is Underpass, the Academy is Street School. Outfits and coats are gone.
  Older items below use the old names.
- Classic (1 per pen), Twins (2 per pen: porcupine + porcupette) and Burrows (pens in two parts) modes
- 47,300 bundled levels: 1000 per size and difficulty, Classic 5×5–10×10, Twins 9×9–12×12, Burrows 6×6–10×10
  (except Twins 12×12 hard: 300 so far), plus the retired Twins 8×8
  (only two solutions exist on that board)
- Explained hints: first tap shows *why* (spotlight on the pen/row/column), second tap applies it
- Hints name their technique: Last spot, No room, Fence, Follow-through
- Levels open one after the other; Endless opens after 100 levels of a size and difficulty
- Porcupine Academy: eight interactive lessons, linked from hints
- Shaded × tiles
- Daily Classic 7×7 and Daily Twins 9×9 (both medium), 🔥 streak (either daily keeps it)
- Endless with Easy / Medium / Hard (Classic 5–9, Twins 9, Burrows 6–9)
- Undo/redo, clear, hints, Auto-X, timer, best times, progress saving
- Themes: Meadow, Ocean, Night, Contrast (high contrast, thicker pen borders)
- Full pens glow (firmer haptic); porcupines hop one by one on a win before the win card opens
- Porcupine character: puffs up on a conflict, dozes after 20 s without a move, cheers on a win
- Win card: "Challenge me" (next difficulty, then size) and "Back to menu"
- Home: one tap to continue the unfinished puzzle or the next one of the same kind
- Home: illustrated daily cards, 7-day streak strip, pen-coloured level tiles
- Share a daily result as spoiler-free text (win card and home); hints are counted per game
- Streak freeze: one missed day per week is covered (❄️ in the streak strip)
- Daily calendar: play past dailies (they don't count for the streak)
- Settings: "Double-tap to place" and "Pen patterns" (textures for colourblind players)
- CI: type check + lint + tests on every PR; EAS Update to `preview` after merge

## Needs checking on a real phone

These couldn't be tested in the browser:

- [ ] **VoiceOver test (iPhone, about 2 minutes):** speech was only checked in code and in the browser.
      1. Say "Hey Siri, turn on VoiceOver". One tap selects, a double-tap presses.
      2. Open Classic 5×5, select a square and double-tap it: is the change read out once (not twice, not never)?
      3. With a square selected, swipe up or down: are "Place a hedgehog" and "Read this garden / row / column" there, and do they work?
      4. Press Hint: is the whole hint read out, with the garden and squares named?
      5. Solve the puzzle: does it jump to "Solved!"?
      6. Say "Hey Siri, turn off VoiceOver". On Android, the same with TalkBack, also with "Double-tap to place" on.
- [ ] **Endless generation time:** Twins 9×9 Hard took ~0.5 s on a Mac; the phone may be 2–4×
      slower. If the "Preparing your puzzle…" spinner feels long, options: drop 9×9 Hard from
      Endless, or pre-generate a pool of endless puzzles.
- [ ] **Difficulty feel:** do Easy / Medium / Hard match how hard levels actually feel? The
      thresholds are in `difficultyOf` in `src/core/grader.ts`. Changing them invalidates the
      bundled pool's labels and changes endless layouts (see CLAUDE.md).
- [ ] **Shaded × tiles:** all crossed-out cells share one light overlay (no shadow, after feedback).
      Clear enough in every theme on a real screen?
- [ ] **Share sheet:** opens from the win card and from Home, on iOS and Android?
- [ ] **Optional:** run `npm run validate-pool` in CI too (needs a workflow change; ~1 min).

## Code health (from the review on Dec 25, 2026)

- [x] **Smaller save file** [Go, S]. Boards are stored with one character per cell, so Android can still read the save file
      (its limit is about 2 MB) after more than 5000 solved 10×10 levels. If anyone gets near that: drop solved boards.
- [x] **Friendly crash screen** [Go, S]. If a screen fails, a sleepy hedgehog offers "Try again" and "Back to menu".

## Roadmap (not started)

Goal: be the puzzle app that **teaches the logic**, **feels great to play** and is **fun to
share**, where competitors (Queens, Star Battle apps) are mostly a bare grid.

Tags: **[Go]** = pure JS, works in Expo Go. **[Build]** = needs a development/store build or a
backend, so it's outside the current Expo Go workflow. Size: S / M / L.

**Suggested next:** 5.7 Fill Twins 12×12 hard.

### 1. Teaching (our main edge)

Explained hints already exist (`core/explain.ts`, `components/Game/hintText.ts`); build on them.

- [x] **1.1 Named techniques** [Go, S]. Give each hint type a friendly name and show it in the
      hint ("Fence: these 2 pens…"), e.g. *Last spot* (forced), *No room* (would block),
      *Fence* (pigeonhole), *Follow-through* (chain).
- [x] **1.2 Porcupine Academy** [Go, M]. Eight lessons: the basics, Last spot, No room, Fence, Big fence,
      Follow-through, Twins and Burrows (`core/academy.ts`). Hints link to the matching lesson. Possible later:
      practice puzzles per trick, a reward for finishing all lessons.
- [x] **1.3 Trick trainer** [Go, M]. Count which tricks a player needs hints for (hints already name them, but nothing is
      saved yet) and offer short practice: "Big hedge caught you three times. Try five positions." Done: practice
      in Street School, with bars that rise from Rookie to Legend.

### 2. Daily & sharing (growth)

- [x] **2.1 Spoiler-free share card** [Go, S]. Wordle-style text via the built-in `Share` API:
      `🚷 No Plus One #142 · 1:37 · no hints 🔥12`. Needs a hints-used flag per game.
- [x] **2.2 Streak freeze** [Go, S]. One missed day per week is forgiven. Change
      `core/streak.ts` + tests. (Done without storing anything: freezes follow from the solved days.)
- [x] **2.3 Daily calendar / archive** [Go, M]. Month view of solved dailies; play missed days.
      Daily ids are date-based, so past dailies can always be opened.
- [x] **2.4 Streak rewards** [Go, S]. Scarf at 7, Blossom theme at 30, crown at 100 days (best streak).
- [ ] **2.5 Friend leaderboards** [Build, L]. Compare daily times via share codes; needs a backend.
- [x] **2.6 Pre-computed dailies** [Go, M]. 18 months of dailies ship with the app (Dec 22, 2026 to June 21, 2028)
      and then repeat, so everyone has the same puzzle on the same day whatever their app version.
      To add more, see `scripts/generate-dailies.ts`; do it before the repeats start.
- [x] **2.7 Sunday Underpass** [Go, S]. One special Burrows puzzle each Sunday, the same for everyone, with its own stamp in
      the calendar. The published dailies stay unchanged. Done: Underpass 9×9 medium, extra to the dailies (no effect on the streak).
- [x] **2.8 Daily reminder** [Go, S]. Off by default, offered after the second daily, at a time the player picks; skipped once
      that day's puzzle is solved. Local notifications (`expo-notifications`); check first that they work in Expo Go on iOS.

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
- [x] **3.6 Replace the remaining emoji** [Go, S]. Mostly plain text now; flame, snowflake and lock are line icons.
      The 🦔 and 🔥 in the shared text stay.
- [x] **3.7 Relaxed mode** [Go, S]. A setting that hides the timer and best times.

### 4. Accessibility

- [x] **4.1 Pen patterns** [Go, M]. Optional texture/pattern per pen (dots, stripes…) so pens
      don't rely on colour alone. Big win for colourblind players; competitors lack it.
- [x] **4.2 High-contrast theme** [Go, S]. Thicker pen borders, strong colours.
- [x] **4.3 Pinch-to-zoom** [Go, M]. Two fingers zoom and move the board (all sizes), one finger still marks.
- [x] **4.4 Screen-reader pass** [Go, S]. Moves, conflicts and hints are read out; squares have an actions menu.

### 5. New content & modes

- [x] **5.2 Burrows** [Go, L]. A pen made of two separate areas joined by a "tunnel". A full mode: 15,000 levels
      (6×6–10×10), Endless, an Academy lesson, statistics, and two achievements (head lamp, red clay coat).
- [x] **5.4 Fill Twins 10×10 to 1000** [Go, S].
- [x] **5.6 Bigger Twins boards** [Go, L]. 11×11 and 12×12 (`scripts/twinsGenerator.ts`), with an 11th and 12th garden colour and pattern.
      13×13 is possible but slow (about half a minute per level, and squares of 26 pt on a small phone).
- [ ] **5.7 Fill Twins 12×12 hard from 300 to 1000** [Go, S]. `npm run generate-pool -- --only twins` (about 6 hours of CPU), then
      `npm run validate-pool` and a PR.

New modes plug into the rule list in `core/validator.ts`; the grader/generator need matching
support before they can produce levels.

### 6. Progress & stats

- [x] **6.1 Statistics screen** [Go, M]. Solved per mode/size/difficulty, best and average
      times, hint-free solves.
- [x] **6.2 Achievements** [Go, M]. Eleven goals, each unlocking an outfit or the Blossom theme (`core/rewards.ts`).
- [x] **6.3 More kinds of rewards** [Go, M–L]. Unlocked by new achievements (never move existing rewards or raise goals,
      so nobody loses what they earned). Locked ones stay hidden in Settings (done for all, Blossom too).
      Can be built one kind at a time, suggested order:
  - [x] **Hedgehog coats** (S): brown, white, midnight blue, gold; combine with every outfit.
  - [x] **More themes** (M): Autumn (250 puzzles) and Winter (30 dailies). Idea for later: Candy.
  - [x] **Win celebrations** (M): confetti (150 puzzles), disco (200), falling leaves (75 Endless), fireflies (100 Twins).
- [x] **6.4 Cooler wearables and coats** [Go, S–M]. Ten wearables and seven coats with patterns, each with its own achievement.

### 7. Launch & business

- [ ] **7.0 Check the name** [–, S]. A quick web search found no game or brand called "Hedge & Hog"; do a proper
      trademark and app store check before a release.
- [ ] **7.1 Store build** [Build, M]. Own app via EAS Build + submit (still no custom native
      code). `expo-audio` then needs its config plugin with `microphonePermission: false`,
      `recordAudioAndroid: false` and `enableBackgroundPlayback: false`. Note: progress saved in Expo Go won't carry over to the store app.
- [ ] **7.2 Cloud backup / sync of progress** [Build, L]. Needs accounts and a backend
      (e.g. Supabase or Firebase); today progress lives only in AsyncStorage on the phone.
- [ ] **7.3 Light analytics** [Build, M]. Where players quit and how long levels take, to tune
      difficulty thresholds (careful: changing them affects the pool, see CLAUDE.md).
- [ ] **7.4 Fair monetization** [Build, M]. Everything core free, offline, no login, no
      energy timers; one-time unlock for extra themes, the full daily archive and Academy extras.
