# Testing

## Test Stack

- **Jest** for unit and component tests
- **React Native Testing Library** for rendering and interaction tests
- **Maestro** for mobile flow automation

Scripts are in `package.json` (`test`, `test:ci`, `e2e-test`, `verify`). `pnpm e2e-test` needs Maestro (`pnpm install-maestro`) and targets the development app id.

## What To Cover

- Pure helpers and transformations
- Form validation and submission logic
- Shared UI primitives with meaningful interaction
- Feature logic that can regress without full device testing
- Critical navigation and onboarding flows when routes or startup behavior change
- **SQLite query functions** — import from `features/*/queries.ts` directly and run against in-memory SQLite via `createTestDb()` from `@/test-utils/sqlite-db`; no React context or mocking needed

## Current Reality

- Existing Jest coverage is strongest around UI primitives and smaller helpers
- Maestro exists, but some scenarios still reflect starter/demo flows and should be refreshed as the product evolves

## Expectations For Changes

- Add or update Jest tests when changing reusable components, helpers, or important feature logic
- Run targeted tests after meaningful edits
- Prefer `pnpm verify` before wrapping larger tasks
- If onboarding, navigation, or critical app flows change, assess whether Maestro coverage should also change
- Verify UI changes in the browser via the `spendwise-web` config in `.claude/launch.json` (Expo web, port 8081). A "createSyncAccessHandle … already has the database file open" error means another 8081 tab holds the web SQLite file; close it, or use `127.0.0.1:8081` for separate storage

## Suggested Priorities

- Refresh Maestro journeys to match current Spendwise screens
- Add tests around budgets/import/security flows as those areas mature
