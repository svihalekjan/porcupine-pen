# Hedge & Hog

A mobile logic puzzle: place hedgehogs so that every row, column and coloured garden has the right number and none
of them touch. Made with Expo (React Native, TypeScript); runs in Expo Go.

```bash
npm ci             # install
npx expo start     # run (add --web for the browser)
npm run check      # type check, lint and tests
```

- `src/app/`: the screens (Expo Router)
- `src/core/`: the rules, solver, hints and levels; plain TypeScript without React
- `src/components/`, `src/store/`, `src/services/`: the interface, game state and phone features
- `tests/`, `scripts/`: unit tests, and the generators for levels and sounds

The full code map and the things that are easy to break are in [`../CLAUDE.md`](../CLAUDE.md), plans in
[`../NEXT_STEPS.md`](../NEXT_STEPS.md).
