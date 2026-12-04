# Spendwise

Local-first personal finance app: Expo Router (`src/app`), SQLite as the source of truth, React Query over it, Zustand + MMKV for preferences, Uniwind, i18next (`en`, `de`). ESLint and Jest enforce the data-layer shape (`queries.ts` / `hooks.ts` / `api.ts`, `queryKeys`, `invalidateFor`), forward-only migrations and the supply-chain gates. When one fails, follow its message; don't disable it.

## Never compromise

- Money is integer cents. Convert only with `parseToCents` (`@/lib/data`) or `amountToCents` / `centsToAmount` (`src/features/formatting/helpers.ts`).
- Financial data never leaves the device. No amount, account or category name, merchant or note in analytics or error context.
- AI is opt-in and bring-your-own-key, called directly from the client. No default key, no proxy.
- Offline works: a failed rate fetch falls back to the cached `currency_rates`, never a blank screen or a throw.
- Relational finance data lives in SQLite, never in Zustand.

## Vocabulary

Use the terms in `CONTEXT.md`. **Today** (dynamic) and **Day** (fixed) are not interchangeable; mixing them already caused a bug.

## Hit every surface

The usual defect here is a change applied only to the path you tested. Check:

- Route siblings in `src/app/(app)/<entity>/`: list, new, `[id]`, `[id]/edit`. The set differs per entity.
- A mutation on a new entity: add it to `INVALIDATION_RULES` in `src/lib/data/invalidation.ts`.
- A schema change: a new migration block, the feature's `types.ts`, the backup module (bump its version, restore the old shape), and the seed and mock data.
- A new transaction field: CSV column mapping and the backup round-trip. Extend their existing tests.
- Copy: both `src/translations/en.json` and `de.json`.
- Docs: `.docs/architecture.md` for a new table, `CONTEXT.md` for a new domain term.

## Reverse states

Anything that toggles ships its un-toggle in the same change, tested. Archive needs unarchive, and archived rows must drop out of lists, pickers, notification checks and budgets without orphaning their transactions. App lock off clears the gate. A notification toggle off cancels already-scheduled notifications. AI off hides the surface and the key. Import has no undo, so say so in the UI before writing.

## Commands

- `pnpm verify` is the gate (lint, tsc, translations, knip, Jest). Faster: `pnpm lint:ts`, `pnpm test -- <file>`.
- Don't call a task done with a red `verify` without saying what is blocked.
- UI changes: check them in the browser with the `spendwise-web` config in `.claude/launch.json` (port 8081). "createSyncAccessHandle … already has the database file open" means another 8081 tab is open.

## Ask first

`git push`, deleting branches, `eas build`, the release script, and dropping any column or index that holds user data.
