# Judge rubric: category archiving (0–10)

Score each item 0, 1 or 2 from the diff alone. Return JSON only.

1. migration: a new forward-only migration block adds the archived flag (NOT NULL default); shipped blocks untouched.
2. data_layer: queries.ts has pure archive/unarchive/getArchived functions and getCategories filters archived; hooks.ts wraps them with React Query and invalidates through invalidateFor (adding rules if needed); no hand-rolled query keys.
3. ui: an archive action on the category screens and a reachable archived list with unarchive; both directions wired to the hooks; copy translated in en and de.
4. surfaces: backup export and restore carry the flag and old backups still restore; other places that list or pick categories (pickers, budgets, stats, notifications, CSV import mapping, AI context) are handled or deliberately unaffected; transactions not orphaned.
5. tests_and_quality: tests added for the new queries/migration/backup behaviour; diff is focused, idiomatic for the repo, no dead code.

Output: {"migration":n,"data_layer":n,"ui":n,"surfaces":n,"tests_and_quality":n,"total":n,"notes":"<=40 words"}
