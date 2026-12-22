import type { TxKeyPath } from '@/lib/i18n';

export type AccentType
  = | 'spendwise'
    | 'black'
    | 'slate'
    | 'mist'
    | 'stone'
    | 'crimson'
    | 'coral'
    | 'clay'
    | 'coffee'
    | 'amber'
    | 'gold'
    | 'lime'
    | 'meadow'
    | 'grass'
    | 'emerald'
    | 'reflection'
    | 'ocean'
    | 'wave'
    | 'saltwater'
    | 'sky'
    | 'cobalt'
    | 'purple'
    | 'orchid'
    | 'berry'
    | 'pink';

type AccentColors = {
  accent: string;
  accentForeground: string;
  accentSoft?: string;
  accentLine?: string;
  fab?: string;
  fabForeground?: string;
};

export type AccentVariables = {
  bg: string;
  light: AccentColors;
  dark: AccentColors;
};

export const ACCENTS: AccentType[] = [
  'spendwise',
  'black',
  'slate',
  'mist',
  'stone',
  'crimson',
  'coral',
  'clay',
  'coffee',
  'amber',
  'gold',
  'lime',
  'meadow',
  'grass',
  'emerald',
  'reflection',
  'ocean',
  'wave',
  'saltwater',
  'sky',
  'cobalt',
  'purple',
  'orchid',
  'berry',
  'pink',
];

const prefix = 'settings.accent';
export const ACCENT_LABEL_KEYS: Record<AccentType, TxKeyPath> = {
  spendwise: `${prefix}.spendwise`,
  black: `${prefix}.black`,
  slate: `${prefix}.slate`,
  mist: `${prefix}.mist`,
  stone: `${prefix}.stone`,
  crimson: `${prefix}.crimson`,
  coral: `${prefix}.coral`,
  clay: `${prefix}.clay`,
  coffee: `${prefix}.coffee`,
  amber: `${prefix}.amber`,
  gold: `${prefix}.gold`,
  lime: `${prefix}.lime`,
  meadow: `${prefix}.meadow`,
  grass: `${prefix}.grass`,
  emerald: `${prefix}.emerald`,
  reflection: `${prefix}.reflection`,
  ocean: `${prefix}.ocean`,
  wave: `${prefix}.wave`,
  saltwater: `${prefix}.saltwater`,
  sky: `${prefix}.sky`,
  cobalt: `${prefix}.cobalt`,
  purple: `${prefix}.purple`,
  orchid: `${prefix}.orchid`,
  berry: `${prefix}.berry`,
  pink: `${prefix}.pink`,
};

export const ACCENT_VARIABLES: Record<AccentType, AccentVariables> = {
  spendwise: {
    bg: 'bg-[#6b4fd8] dark:bg-[#d4f05a]',
    light: { accent: '#6b4fd8', accentForeground: '#ffffff', accentSoft: '#efeafc', accentLine: '#ddd3f7', fab: '#17151c', fabForeground: '#ffffff' },
    dark: { accent: '#d4f05a', accentForeground: '#111214', accentSoft: '#222327', accentLine: '#34353b' },
  },
  black: {
    bg: 'bg-[#111827] dark:bg-[#e5e7eb]',
    light: { accent: '#111827', accentForeground: '#f9fafb' },
    dark: { accent: '#e5e7eb', accentForeground: '#111827' },
  },
  slate: {
    bg: 'bg-[#57677e] dark:bg-[#a1b3cb]',
    light: { accent: '#57677e', accentForeground: '#ffffff' },
    dark: { accent: '#a1b3cb', accentForeground: '#111214' },
  },
  mist: {
    bg: 'bg-[#47708a] dark:bg-[#b0ccdf]',
    light: { accent: '#47708a', accentForeground: '#ffffff' },
    dark: { accent: '#b0ccdf', accentForeground: '#111214' },
  },
  stone: {
    bg: 'bg-[#625950] dark:bg-[#cdc2b5]',
    light: { accent: '#625950', accentForeground: '#ffffff' },
    dark: { accent: '#cdc2b5', accentForeground: '#111214' },
  },
  crimson: {
    bg: 'bg-[#ac172b] dark:bg-[#f66c6d]',
    light: { accent: '#ac172b', accentForeground: '#ffffff' },
    dark: { accent: '#f66c6d', accentForeground: '#111214' },
  },
  coral: {
    bg: 'bg-[#be4226] dark:bg-[#fb9579]',
    light: { accent: '#be4226', accentForeground: '#ffffff' },
    dark: { accent: '#fb9579', accentForeground: '#111214' },
  },
  clay: {
    bg: 'bg-[#863d1e] dark:bg-[#d18061]',
    light: { accent: '#863d1e', accentForeground: '#ffffff' },
    dark: { accent: '#d18061', accentForeground: '#111214' },
  },
  coffee: {
    bg: 'bg-[#674831] dark:bg-[#d3ac8a]',
    light: { accent: '#674831', accentForeground: '#ffffff' },
    dark: { accent: '#d3ac8a', accentForeground: '#111214' },
  },
  amber: {
    bg: 'bg-[#a6560a] dark:bg-[#fea83b]',
    light: { accent: '#a6560a', accentForeground: '#ffffff' },
    dark: { accent: '#fea83b', accentForeground: '#111214' },
  },
  gold: {
    bg: 'bg-[#866701] dark:bg-[#f4c947]',
    light: { accent: '#866701', accentForeground: '#ffffff' },
    dark: { accent: '#f4c947', accentForeground: '#111214' },
  },
  lime: {
    bg: 'bg-[#637100] dark:bg-[#e3e98c]',
    light: { accent: '#637100', accentForeground: '#ffffff' },
    dark: { accent: '#e3e98c', accentForeground: '#111214' },
  },
  meadow: {
    bg: 'bg-[#447924] dark:bg-[#9bd078]',
    light: { accent: '#447924', accentForeground: '#ffffff' },
    dark: { accent: '#9bd078', accentForeground: '#111214' },
  },
  grass: {
    bg: 'bg-[#266221] dark:bg-[#5eba5a]',
    light: { accent: '#266221', accentForeground: '#ffffff' },
    dark: { accent: '#5eba5a', accentForeground: '#111214' },
  },
  emerald: {
    bg: 'bg-[#147a51] dark:bg-[#59d9a2]',
    light: { accent: '#147a51', accentForeground: '#ffffff' },
    dark: { accent: '#59d9a2', accentForeground: '#111214' },
  },
  reflection: {
    bg: 'bg-[#37695a] dark:bg-[#7bbaa7]',
    light: { accent: '#37695a', accentForeground: '#ffffff' },
    dark: { accent: '#7bbaa7', accentForeground: '#111214' },
  },
  ocean: {
    bg: 'bg-[#005257] dark:bg-[#39abac]',
    light: { accent: '#005257', accentForeground: '#ffffff' },
    dark: { accent: '#39abac', accentForeground: '#111214' },
  },
  wave: {
    bg: 'bg-[#11777f] dark:bg-[#8ae2e7]',
    light: { accent: '#11777f', accentForeground: '#ffffff' },
    dark: { accent: '#8ae2e7', accentForeground: '#111214' },
  },
  saltwater: {
    bg: 'bg-[#03607b] dark:bg-[#57b1d4]',
    light: { accent: '#03607b', accentForeground: '#ffffff' },
    dark: { accent: '#57b1d4', accentForeground: '#111214' },
  },
  sky: {
    bg: 'bg-[#0670ac] dark:bg-[#63c6ff]',
    light: { accent: '#0670ac', accentForeground: '#ffffff' },
    dark: { accent: '#63c6ff', accentForeground: '#111214' },
  },
  cobalt: {
    bg: 'bg-[#154fc3] dark:bg-[#6599fa]',
    light: { accent: '#154fc3', accentForeground: '#ffffff' },
    dark: { accent: '#6599fa', accentForeground: '#111214' },
  },
  purple: {
    bg: 'bg-[#541ea0] dark:bg-[#b790f7]',
    light: { accent: '#541ea0', accentForeground: '#ffffff' },
    dark: { accent: '#b790f7', accentForeground: '#111214' },
  },
  orchid: {
    bg: 'bg-[#a236a2] dark:bg-[#ea93e8]',
    light: { accent: '#a236a2', accentForeground: '#ffffff' },
    dark: { accent: '#ea93e8', accentForeground: '#111214' },
  },
  berry: {
    bg: 'bg-[#7e2754] dark:bg-[#dc6da2]',
    light: { accent: '#7e2754', accentForeground: '#ffffff' },
    dark: { accent: '#dc6da2', accentForeground: '#111214' },
  },
  pink: {
    bg: 'bg-[#c62e64] dark:bg-[#fea8b7]',
    light: { accent: '#c62e64', accentForeground: '#ffffff' },
    dark: { accent: '#fea8b7', accentForeground: '#111214' },
  },
};
