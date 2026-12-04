import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const root = join(__dirname, '..');

const cases: { name: string; file: string; code: string; rule: string | null }[] = [
  { name: 'registry key', file: 'src/features/x/hooks.ts', code: 'useQuery({ queryKey: queryKeys.accounts.all });\n', rule: null },
  { name: 'literal key', file: 'src/features/x/hooks.ts', code: 'useQuery({ queryKey: [\'accounts\'] });\n', rule: 'no-restricted-syntax' },
  { name: 'local keys object', file: 'src/features/x/hooks.ts', code: 'const keys = { list: [\'transactions\', \'list\'] };\nuseQuery({ queryKey: keys.list });\n', rule: 'no-restricted-syntax' },
  { name: 'hand-rolled invalidation', file: 'src/features/x/hooks.ts', code: 'queryClient.invalidateQueries();\n', rule: 'no-restricted-syntax' },
  { name: 'barrel re-export', file: 'src/features/x/api.ts', code: 'export * from \'./hooks\';\n', rule: null },
  { name: 'barrel side-effect import', file: 'src/features/x/api.ts', code: 'import \'./register\';\n', rule: 'no-restricted-syntax' },
  { name: 'dropDb via @/lib/sqlite', file: 'src/features/x/hooks.ts', code: 'import { dropDb } from \'@/lib/sqlite\';\n\nexport { dropDb };\n', rule: 'no-restricted-imports' },
  { name: 'seedDefaults via relative path', file: 'src/features/x/hooks.ts', code: 'import { seedDefaults } from \'../../lib/sqlite/seed\';\n\nexport { seedDefaults };\n', rule: 'no-restricted-imports' },
  { name: 'dropDb inside lib/dev', file: 'src/lib/dev/x.ts', code: 'import { dropDb } from \'../sqlite\';\n\nexport { dropDb };\n', rule: null },
  { name: 'react in queries.ts', file: 'src/features/x/queries.ts', code: 'import { useState } from \'react\';\n\nexport { useState };\n', rule: 'no-restricted-imports' },
];

// ESLint's flat config is ESM, so lint in a child process instead of Jest's CJS runtime.
const script = `
import { ESLint } from 'eslint';
const eslint = new ESLint({ cwd: process.cwd() });
const cases = JSON.parse(process.argv[1]);
const out = [];
for (const c of cases) {
  const [result] = await eslint.lintText(c.code, { filePath: c.file });
  out.push(result.messages.map((m) => m.ruleId));
}
process.stdout.write(JSON.stringify(out));
`;

describe('data-layer ESLint rules', () => {
  const ruleIds: (string | null)[][] = JSON.parse(execFileSync(
    process.execPath,
    ['--input-type=module', '-e', script, JSON.stringify(cases)],
    { cwd: root, encoding: 'utf8' },
  ));

  for (const [i, { name, rule }] of cases.entries()) {
    it(`${name} -> ${rule ?? 'allowed'}`, () => {
      expect(ruleIds[i]).not.toContain(null);
      const restricted = ruleIds[i]!.filter((id) => id === 'no-restricted-syntax' || id === 'no-restricted-imports');
      expect(restricted).toEqual(rule ? expect.arrayContaining([rule]) : []);
    });
  }
});
