# Spendwise

Expo + React Native personal finance app (SQLite, React Query, Uniwind, i18next en/de). Architecture: [`.docs/architecture.md`](.docs/architecture.md). Domain terms: [`CONTEXT.md`](CONTEXT.md); Today and Day are not interchangeable.

- pnpm only.
- `pnpm verify` is the gate: lint, tsc, translations, knip, Jest.
- Testing and UI verification: [`.docs/testing.md`](.docs/testing.md).

## Product contracts

- Money is integer cents. Convert with `parseToCents` (`@/lib/data`) or `amountToCents` / `centsToAmount` (`src/features/formatting/helpers.ts`); never store or compute floats.
- Financial data never leaves the device. `captureError` drops exception messages and unlisted context keys; never pass amounts, names, merchants or notes to PostHog.
- AI is bring-your-own-key. No key, no request. Never add a default or fallback key, never route AI traffic through a Spendwise-owned endpoint.
- A failed rate fetch degrades to the last cached rate in `currency_rates`, never to a blank screen or a thrown error.
- Anything that toggles ships its un-toggle in the same change, tested: archive and unarchive, app lock off clears the gate, AI disable hides the surface and the key, auto-backup off. Import has no undo, so say so in the UI before the write.

## Hit every surface

- Route siblings: `src/app/(app)/<entity>` splits list / new / `[id]` / `[id]/edit`, and the set differs per entity. Change siblings together.
- A new transaction field gets a CSV column mapping (`csv-parser.ts`) unless there is a reason to skip it. `csv-parser.test.ts` and `backup.test.ts` fail until the column is mapped or skipped, round-trips the backup, bumps its version and restores the old shape.
- A new NOT NULL column breaks the seed and mock-data modules.
- A mutation touching a new entity needs that entity in `src/lib/data/invalidation.ts`; lint only checks that `queryKey` references `queryKeys` and that `invalidateQueries` is not called directly.

## Blast radius

- `dropDb` and the seed and mock-data modules destroy rows. Never call them from app code, a test on a real DB, or a debug reset path. Lint only blocks importing them outside `lib/dev`, `lib/sqlite` and `test-utils`.
- Deleting a column or index loses the data for good.
- No `git push`, branch deletion, `eas build` or release script unless asked.

ESLint rule names come from `@antfu/eslint-config` (`react/…`, `ts/…`, `style/…`); check `npx eslint --print-config <file>` before writing a disable comment.
