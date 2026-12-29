# Architecture

## High-Level Overview

Spendwise is a local-first mobile finance app. Most user data stays on-device and the app bootstraps the local database at startup.

Core layers:

- **Expo Router** for navigation and route files
- **SQLite** for relational finance data
- **React Query** for query/mutation orchestration and cache invalidation
- **Zustand + MMKV** for persisted preferences and lightweight app state
- **Uniwind** for styling

## App Startup

`src/app/_layout.tsx` is the runtime entry point. It mounts app-wide providers around `SQLiteProvider`, whose `onInit` runs `bootstrapApp` (`src/lib/app-bootstrap.ts`, 15 s timeout, splash hidden when it settles):

1. Runs schema migrations (`migrateDb`)
2. Ensures the Android notification channel
3. Syncs due scheduled transactions

The provider tree then mounts the background workers and gates:

- `CurrencyRatesInitializer` — fetches/refreshes rates
- `ScheduledTransactionsProcessor` — reprocesses due rules and runs all notification checks (upcoming bills, budget alerts, low balance, weekly digest, recommendations) on launch, foreground resume, and daily
- `AutoBackupProcessor`
- `SecurityLock` — global app lock gate
- `PersistentTabBar`

## Data Layers

### SQLite

SQLite is the source of truth for core finance entities. Schema and migrations live in `src/lib/sqlite/migrations.ts`.

Foreign keys are enforced per connection: `migrateDb` runs `PRAGMA foreign_keys = ON`, and any future connection must set it too, or tag cascades silently stop.

### React Query

Each feature splits data access into `queries.ts` (plain `async (db, ...)` functions, testable against in-memory SQLite), `hooks.ts` (React Query wrappers) and `api.ts` (re-export barrel). Cache keys come from `queryKeys` (`src/lib/data/query-keys.ts`) and invalidation from `invalidateFor` (`src/lib/data/invalidation.ts`). ESLint flags a `queryKey` that does not reference `queryKeys` and any direct `invalidateQueries` call; it cannot check that a new entity has an invalidation rule.

### Zustand + MMKV

Use the app store for non-relational persisted state such as:

- profile and onboarding status
- formatting and theme preferences
- language
- app lock settings
- AI provider
- form defaults and recent selections

AI keys are read through the app store but saved with `expo-secure-store` (`src/lib/secret-storage.ts`), not in the persisted state. The one exception is a key from an older version that secure storage refused: it stays in the settings and is retried on the next launch.

Do not move transactional finance records into Zustand.

## Routing

- Route files live in `src/app`
- Most route files should stay thin and delegate to feature screens
- Primary visible tabs are home, transactions, categories, and stats
- `/transactions` is the shared route for seeded transaction drill-downs via `accountId`, `categoryId`, `type`, `search`, and `period` params; build links with `buildTransactionsHref` (`src/features/transactions/route-params.ts`). A `period` param writes the global Period on mount
- Additional routed flows include accounts, transactions, categories (list, detail, new, edit), scheduled transactions, AI, onboarding, and settings subpages
- SDK 56 native tabs are deferred because the app uses a custom persistent tab bar with a central add/scan action. Keep route transitions simple unless a screen has a clear native affordance.

## Expo SDK 56

- EAS Update uses Hermes bytecode diffing through `updates.enableBsdiffPatchSupport`.
- The React Native New Architecture is always used on SDK 56; do not add `newArchEnabled` to app config.
- `expo-widgets`, Live Activities, and Expo UI are deferred until their APIs are stable enough for production use in this app.

## Feature Layout

The codebase is feature-first: screens, components, the data trio above, `types.ts` and helpers live together in `src/features/<feature>`. Keep feature logic there unless it is broadly reusable.

## Styling

- Use `className` with Uniwind utilities
- Reuse `src/components/ui` primitives before creating one-off controls
- Keep theme tokens and shared styling behavior centralized

## Internationalization

- Translations live in `src/translations`
- Prefer translation keys over hardcoded user-facing strings

## Privacy And Security

- Finance data is stored locally in SQLite
- Preferences and lightweight persisted state are stored in MMKV
- AI keys are stored with `expo-secure-store` and excluded from Android's backup; the database and preferences reach Google only when the user has turned on the switch in the backup settings and Android's own backup (`withBackupRules` and `withGoogleBackupAgent` in `plugins/android-build.ts`). The switch is a file that `plugins/GoogleBackupAgent.kt` checks; direct phone-to-phone transfer ignores it on Android 9 and later
- AI requests are sent directly from the client to the configured provider (OpenAI, Anthropic, Google Gemini, or OpenCode)
- OpenCode uses a session ID per chat and a separate ID for each receipt. DeepSeek requires assistant reasoning when tools are enabled. Final-turn reasoning stays with the local transcript under the same size limit and is replayed only to OpenCode. Clearing chat resets both the transcript and the session.
- Anonymous error reports (`captureError`; no usage events are sent) go to PostHog only while the `analyticsEnabled` pref is on; exchange rates come from public rate APIs (`src/features/currencies/providers`)
- App lock behavior is managed by the security feature and lock settings in app state
