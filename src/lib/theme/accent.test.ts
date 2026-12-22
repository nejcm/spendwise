import type { AccentType } from './accent';
import { ACCENT_VARIABLES, ACCENTS } from './accent';

const APP_LIGHT = '#efedf5';
const CARD_DARK = '#1c1d21';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

it.each(ACCENTS)('%s is readable as text and under its own icon in both themes', (name: AccentType) => {
  const { bg, light, dark } = ACCENT_VARIABLES[name];
  expect(contrast(light.accent, APP_LIGHT)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(dark.accent, CARD_DARK)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(light.accent, light.accentForeground)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(dark.accent, dark.accentForeground)).toBeGreaterThanOrEqual(4.5);
  expect(bg).toBe(`bg-[${light.accent}] dark:bg-[${dark.accent}]`);
});
