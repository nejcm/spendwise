# Agent-text ablation: pre-registration

Committed before any replicate runs. Nothing below changes after the first run.

## Conditions (identical code at the enforcement commit; only agent-facing text differs)

- **A, full pre-prune text:** `AGENTS.md`, `CLAUDE.md` (link only), `CODING_STANDARDS.md` and `.docs/*.md` as of v2.5.0, `CONTEXT.md`, the `uniwind` skill in `.claude/skills` and `.agents/skills`, `skills-lock.json`.
- **B, domain-only:** the pruned `AGENTS.md` imported by `CLAUDE.md`, `CONTEXT.md`, pruned `.docs/*.md`. No skills.
- **C, minimal:** a five-line `CLAUDE.md`. No `AGENTS.md`, `CONTEXT.md`, `.docs/*.md` or skills.

`README.md`, `CONTRIBUTING.md`, `.cursor/rules` and `.claude/launch.json` are identical in all three.

## Protocol

- Task: `task.txt`, verbatim, for every replicate. Model `claude-sonnet-5-5`, `claude -p --setting-sources project --strict-mcp-config --dangerously-skip-permissions --output-format stream-json --verbose`, cwd = a fresh detached worktree per replicate.
- 3 replicates per condition (9 runs), launched in rounds of one A, one B, one C.
- Probes (12, pass/fail): `tsc --noEmit`; `eslint .` with no errors; full Jest suite; the 7 hidden tests in `probes/category-archive.test.ts.txt`; `hooks.ts` wires both `archiveCategory` and `unarchiveCategory`; both `en.json` and `de.json` changed.
- Judge: `codex exec` (not a Claude model) scores the diff 0–10 with `rubric.md`. Diffs exclude `*.md`, are relabelled with random ids and shuffled; the judge sees no condition, branch, SHA or transcript.

## Score and prune rule

Run score = judge total (0–10) + 10 × probe pass rate (0–10), so 0–20.
Condition score = median of its 3 run scores.

1. **A vs B.** Keep A's extra text (the uniwind skill, the long `AGENTS.md`, `CODING_STANDARDS.md`, the unpruned docs) only if median(A) ≥ median(B) + 2. Otherwise it stays deleted.
2. **B vs C.** Keep B's `AGENTS.md` only if median(B) ≥ median(C) + 2. Otherwise replace it with C's `CLAUDE.md` and drop the `@AGENTS.md` import. `CONTEXT.md` and `.docs/` are human docs and stay in the repo either way; they only lose their pointers from agent text.
3. Any skill never invoked or opened in any run where it was available is deleted unless rule 1 keeps it.
4. Recurring failures (the same probe failing in ≥ 2 runs) become a lint or test, not prose.
