# AI Agent Instructions — Expo (React Native) Cloud Workflow

## 1. Environment & Compatibility Rules

* This application is developed via a **cloud-only workflow** and tested exclusively inside **Expo Go** on **iOS and Android** (no local computer, no Xcode/Android Studio, no custom development build).
* **STRICT CONSTRAINT:** **NEVER** install packages that require custom native code (`npx expo prebuild`, editing `ios/` or `android/` folders, or custom config plugins) unless they are built directly into the current Expo Go SDK.
* **ALWAYS** use `npx expo install <package>` instead of `npm install` or `yarn add` to ensure strict version compatibility with the installed Expo SDK.
* Always keep the codebase clean and free of platform-breaking assumptions (test logic for both iOS and Android where applicable, e.g., safe areas, keyboard handling, shadows).

## 2. Tech Stack & Architecture

* **Framework:** React Native with **Expo** (managed workflow).
* **Navigation:** **Expo Router** (file-based routing inside the `app/` directory).
* **Language:** **TypeScript** (strict mode enabled). Avoid `any` types.
* **Styling:** Standard React Native `StyleSheet` or NativeWind (Tailwind CSS) — stay consistent with the existing setup in the repository.
* **State & Storage:** Use Expo-compatible libraries (e.g., `@react-native-async-storage/async-storage`, `expo-secure-store`, or React Context/Zustand).

## 3. Coding Conventions

* Keep components modular, small, and focused. Place reusable UI components in `components/` and shared logic/hooks in `hooks/` or `lib/`.
* Handle loading states, empty states, and errors gracefully so the app does not crash inside Expo Go.
* Always wrap screens with proper safe area handling (`SafeAreaView` from `react-native-safe-area-context`).
* Do not hardcode secrets or API keys directly in source code. Use environment variables prefixed with `EXPO_PUBLIC_` where needed.

## 4. Verification & Delivery Workflow

Because the user reviews and tests changes directly from a mobile phone:

1. **Type Check:** Before committing or opening a Pull Request, always run:

   ```bash
   npx tsc --noEmit
   ```

   Fix all TypeScript errors introduced by your changes.
2. **Lint / Sanity Check:** Ensure there are no broken imports, unused variables, or syntax issues.
3. **Pull Request / Commit Summary:** Keep your summary concise and mobile-friendly. Always include:
   * What changed (bullet points).
   * **How to test in Expo Go** (e.g., which tab/screen to open and what behavior to expect).
   * Confirmation that no native prebuild dependencies were added.

## 5. CI/CD Context (EAS Update)

* Merging to `main` (or pushing to the preview branch) triggers a GitHub Action that runs **EAS Update** (`eas update --branch preview`).
* Do not modify `.github/workflows/` or `eas.json` unless explicitly instructed by the user.
