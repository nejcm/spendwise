/* eslint-disable ts/ban-ts-comment */
/* eslint-disable no-restricted-globals */

import { Uniwind } from 'uniwind';

// Uniwind logs when CSS variables aren't resolved in the Jest RN environment; suppress that noise only.
Uniwind.updateCSSVariables('light', {
  '--color-background': '#fcfcfc',
  '--color-foreground': '#1a1c20',
  '--color-gray-400': '#9ca3af',
  '--color-surface': '#9ca3af',
});
Uniwind.updateCSSVariables('dark', {
  '--color-background': '#1a1c20',
  '--color-foreground': '#fcfcfc',
  '--color-gray-400': '#9ca3af',
  '--color-surface': '#9ca3af',
});

// Its connection timer outlives the tests and keeps Jest workers from exiting.
jest.mock('@tanstack/devtools-event-client', () => ({
  EventClient: class {
    emit() {}
    on() {
      return () => {};
    }
  },
}));

// Mock react-native-worklets first
jest.mock('react-native-worklets', () => ({
  __esModule: true,
  default: {},
}));

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
  const View = require('react-native').View;
  const builder: any = { delay: () => builder, duration: () => builder, easing: () => builder, reduceMotion: () => builder };

  return {
    __esModule: true,
    default: {
      View,
      ScrollView: View,
      createAnimatedComponent: (component: any) => component,
      // Some libraries (e.g. @gorhom/bottom-sheet) expect this helper
      addWhitelistedUIProps: jest.fn(),
    },
    useSharedValue: jest.fn(() => ({ value: 0 })),
    useAnimatedStyle: jest.fn((fn) => fn()),
    useReducedMotion: jest.fn(() => false),
    withTiming: jest.fn((value) => value),
    withSpring: jest.fn((value) => value),
    withDecay: jest.fn((value) => value),
    withDelay: jest.fn((_, value) => value),
    withRepeat: jest.fn((value) => value),
    withSequence: jest.fn((...values) => values[0]),
    cancelAnimation: jest.fn(),
    Easing: {
      linear: jest.fn(),
      ease: jest.fn(),
      quad: jest.fn(),
      cubic: jest.fn(),
      bezier: jest.fn(),
      bezierFn: jest.fn(() => (t: number) => t),
      in: jest.fn((fn) => fn),
      out: jest.fn((fn) => fn),
      inOut: jest.fn((fn) => fn),
    },
    FadeIn: builder,
    FadeOut: builder,
    FadeOutDown: builder,
    FadeInDown: builder,
    FadeInUp: builder,
    FadeInLeft: builder,
    FadeInRight: builder,
    SlideInDown: builder,
    SlideInUp: builder,
    SlideInLeft: builder,
    SlideInRight: builder,
    StretchInX: builder,
    ReduceMotion: { System: 'system', Always: 'always', Never: 'never' },
    Layout: {},
    LayoutAnimationConfig: ({ children }: any) => children,
    LinearTransition: builder,
    Keyframe: jest.fn(),
  };
});

// Mock expo-localization
jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [
    {
      languageTag: 'en-US',
      languageCode: 'en',
      textDirection: 'ltr',
      digitGroupingSeparator: ',',
      decimalSeparator: '.',
      measurementSystem: 'metric',
      currencyCode: 'USD',
      currencySymbol: '$',
      regionCode: 'US',
    },
  ]),
}));

// Mock react-native-mmkv
jest.mock('expo-secure-store', () => {
  const values = new Map<string, string>();
  return {
    getItem: jest.fn((key: string) => values.get(key) ?? null),
    setItem: jest.fn((key: string, value: string) => void values.set(key, value)),
  };
});

jest.mock('react-native-mmkv', () => ({
  MMKV: jest.fn(() => ({
    set: jest.fn(),
    getString: jest.fn(),
    getNumber: jest.fn(),
    getBoolean: jest.fn(),
    delete: jest.fn(),
    clearAll: jest.fn(),
    getAllKeys: jest.fn(() => []),
  })),
  useMMKVString: jest.fn((_key: string) => [undefined, jest.fn()]),
  useMMKVNumber: jest.fn((_key: string) => [undefined, jest.fn()]),
  useMMKVBoolean: jest.fn((_key: string) => [undefined, jest.fn()]),
  useMMKVObject: jest.fn((_key: string) => [undefined, jest.fn()]),
  createMMKV: jest.fn(() => ({
    set: jest.fn(),
    getString: jest.fn(),
    getNumber: jest.fn(),
    getBoolean: jest.fn(),
    remove: jest.fn(),
    trim: jest.fn(),
    clearAll: jest.fn(),
    getAllKeys: jest.fn(() => []),
  })),
}));

// Global window object setup for React Native testing
// @ts-expect-error
global.window = {};

// @ts-expect-error
global.window = global;
