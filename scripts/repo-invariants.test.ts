import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');

// A trust or doctor failure is reported to a human, not silenced by widening these lists.
describe('supply-chain gates', () => {
  it('keeps the pnpm trust policy and its exclusions', () => {
    const workspace = read('pnpm-workspace.yaml');
    expect(workspace).toMatch(/^trustPolicy: no-downgrade$/m);
    const excludes = workspace.split('trustPolicyExclude:')[1]!.split(/\n(?!\s+-)/)[0]!.match(/- (\S+)/g);
    expect(excludes).toEqual(['- semver@6.3.1', '- ua-parser-js@1.0.41']);
  });

  it('keeps the Expo install and doctor exclusions', () => {
    const { expo } = JSON.parse(read('package.json'));
    expect(expo.install.exclude).toMatchSnapshot();
    expect(expo.doctor.reactNativeDirectoryCheck.exclude).toEqual(['react-native-edge-to-edge', 'react-native-restart']);
  });
});
