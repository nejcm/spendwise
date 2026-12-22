import { Uniwind } from 'uniwind';
import { setAccentColor } from '@/lib/store/store';
import { ACCENT_VARIABLES } from './accent';
import { loadSelectedAccentColor } from './use-selected-accent';

jest.mock('uniwind', () => ({ Uniwind: { updateCSSVariables: jest.fn() } }));

function colors(variable: string) {
  const calls = jest.mocked(Uniwind.updateCSSVariables).mock.calls;
  return Object.fromEntries(calls.slice(-2).map(([theme, variables]) => [theme, variables[variable]]));
}

it('paints the add button with the chosen accent and restores the default colours', () => {
  setAccentColor('ocean');
  loadSelectedAccentColor();
  expect(colors('--color-fab')).toEqual({ light: '#005257', dark: '#39abac' });

  setAccentColor('spendwise');
  loadSelectedAccentColor();
  expect(colors('--color-fab')).toEqual({ light: '#17151c', dark: '#d4f05a' });
});

it('paints primary buttons with the accent in dark mode only', () => {
  setAccentColor('ocean');
  loadSelectedAccentColor();
  expect(colors('--color-primary')).toEqual({ light: undefined, dark: ACCENT_VARIABLES.ocean.dark.accent });
});
