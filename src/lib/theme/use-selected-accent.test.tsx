import { Uniwind } from 'uniwind';
import { setAccentColor } from '@/lib/store/store';
import { loadSelectedAccentColor } from './use-selected-accent';

jest.mock('uniwind', () => ({ Uniwind: { updateCSSVariables: jest.fn() } }));

function fabColors() {
  const calls = jest.mocked(Uniwind.updateCSSVariables).mock.calls;
  return Object.fromEntries(calls.slice(-2).map(([theme, variables]) => [theme, variables['--color-fab']]));
}

it('paints the add button with the chosen accent and restores the default colours', () => {
  setAccentColor('ocean');
  loadSelectedAccentColor();
  expect(fabColors()).toEqual({ light: '#07575B', dark: '#07575B' });

  setAccentColor('spendwise');
  loadSelectedAccentColor();
  expect(fabColors()).toEqual({ light: '#17151c', dark: '#d4f05a' });
});
