# Next steps

Where Porcupine Pen stands, and what's open. Newest decisions at the top of each section.

## Done so far

- Classic (1 per pen) and Twins (2 per pen: porcupine + porcupette) modes
- 270 bundled levels: 30 per size, Classic 5×5–10×10, Twins 8×8–10×10, easy → hard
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
      thresholds are in `difficultyOf` in `src/core/grader.ts`. Changing them requires
      `npm run generate-packs`, and it changes daily/endless layouts (see CLAUDE.md, "Determinism").

## Ideas (not started)

- Streak rewards or a calendar view of solved dailies
- Better hints that explain the reasoning ("these two pens fill these two rows") using the grader's techniques
- Optional "double-tap to place" control mode (from the original spec)
- Statistics screen (solved per size, best times, average times)
- More level packs or modes (e.g. fences, obstacles), which the rule engine in `validator.ts` is built for
- Native wrapper / store release (needs a development build, which is outside the Expo Go workflow)
