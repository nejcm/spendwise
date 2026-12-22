import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');

const ALLOWED_TRUST_EXCLUDES = ['semver@6.3.1', 'ua-parser-js@1.0.41', 'expo-sqlite@57.0.7'];
const ALLOWED_DOCTOR_EXCLUDES = ['react-native-edge-to-edge', 'react-native-restart'];
const ALLOWED_INSTALL_EXCLUDES = [
  'eslint-config-expo',
  'expo',
  'expo-build-properties',
  'expo-constants',
  'expo-crypto',
  'expo-dev-client',
  'expo-document-picker',
  'expo-file-system',
  'expo-font',
  'expo-haptics',
  'expo-image',
  'expo-image-manipulator',
  'expo-image-picker',
  'expo-linear-gradient',
  'expo-linking',
  'expo-local-authentication',
  'expo-localization',
  'expo-notifications',
  'expo-router',
  'expo-secure-store',
  'expo-sharing',
  'expo-splash-screen',
  'expo-sqlite',
  'expo-system-ui',
  'expo-updates',
  '@expo/metro-runtime',
  'jest-expo',
];

// Only the top-level scalar and flat list shapes pnpm-workspace.yaml uses; the repo has no direct YAML dependency.
function readWorkspace() {
  const lines = read('pnpm-workspace.yaml').split('\n');
  const unquote = (value: string) => value.replace(/\s+#.*$/, '').trim().replace(/^(['"])(.*)\1$/, '$2');
  const scalar = (key: string) => {
    const line = lines.find((l) => l.startsWith(`${key}:`));
    return line === undefined ? undefined : unquote(line.slice(key.length + 1));
  };
  const list = (key: string) => {
    const start = lines.findIndex((l) => l.trimEnd() === `${key}:`);
    if (start === -1) return [];
    const items: string[] = [];
    for (const line of lines.slice(start + 1)) {
      const item = /^\s+-\s+(.*)$/.exec(line);
      if (!item) break;
      items.push(unquote(item[1]!));
    }
    return items;
  };
  return { trustPolicy: scalar('trustPolicy'), trustPolicyExclude: list('trustPolicyExclude') };
}

function widened(actual: string[], allowed: string[]) {
  return actual.filter((entry) => !allowed.includes(entry));
}

// A trust or doctor failure is reported to a human, not silenced by widening these lists. Removing entries is fine.
describe('supply-chain gates', () => {
  it('keeps the pnpm trust policy without new exclusions', () => {
    const { trustPolicy, trustPolicyExclude } = readWorkspace();
    expect({ trustPolicy }).toEqual({ trustPolicy: 'no-downgrade' });
    expect({ newTrustPolicyExcludes: widened(trustPolicyExclude, ALLOWED_TRUST_EXCLUDES) }).toEqual({ newTrustPolicyExcludes: [] });
  });

  it('adds no Expo install or doctor exclusions', () => {
    const { expo } = JSON.parse(read('package.json'));
    expect({ newInstallExcludes: widened(expo.install?.exclude ?? [], ALLOWED_INSTALL_EXCLUDES) }).toEqual({ newInstallExcludes: [] });
    expect({ newDoctorExcludes: widened(expo.doctor?.reactNativeDirectoryCheck?.exclude ?? [], ALLOWED_DOCTOR_EXCLUDES) }).toEqual({ newDoctorExcludes: [] });
  });
});
