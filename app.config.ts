import type { ConfigContext, ExpoConfig } from '@expo/config';
import type { AppIconBadgeConfig } from 'app-icon-badge/types';

/* eslint-disable perfectionist/sort-imports -- tsx/cjs must be loaded before env.ts is imported */
import 'tsx/cjs';
import Env from './env';
import { withBackupRules, withGoogleBackupAgent, withGradleProps, withR8Optimization, withSystemBarDefaults } from './plugins/android-build';
/* eslint-enable perfectionist/sort-imports */

const EXPO_ACCOUNT_OWNER = 'ncncm';
const EAS_PROJECT_ID = 'c19931e0-c086-4d69-9a71-c64aea5c6f5a';
const IS_CI = process.env.CI === 'true';
// `expo start` never builds native icons, so drawing badges there only delays the dev server.
const IS_DEV_SERVER = process.argv[2] === 'start';

const appIconBadgeConfig: AppIconBadgeConfig = {
  // Avoid CI prebuild failures from image processing in badge plugin.
  enabled: Env.EXPO_PUBLIC_APP_ENV !== 'production' && !IS_CI && !IS_DEV_SERVER,
  badges: [
    {
      text: Env.EXPO_PUBLIC_APP_ENV,
      type: 'banner',
      color: 'white',
    },
    {
      text: Env.EXPO_PUBLIC_VERSION.toString(),
      type: 'ribbon',
      color: 'white',
    },
  ],
};

export default ({ config }: ConfigContext): ExpoConfig =>
  withSystemBarDefaults(withGoogleBackupAgent(withBackupRules(withR8Optimization(withGradleProps({
    ...config,
    name: Env.EXPO_PUBLIC_NAME,
    description: `${Env.EXPO_PUBLIC_NAME} is a free, local-first finance app with private on-device data and optional AI features.`,
    owner: EXPO_ACCOUNT_OWNER,
    scheme: Env.EXPO_PUBLIC_SCHEME,
    slug: 'spendwise',
    version: Env.EXPO_PUBLIC_VERSION.toString(),
    icon: './assets/icon/spendwise.png',
    userInterfaceStyle: 'automatic',
    updates: {
      enableBsdiffPatchSupport: true,
      fallbackToCacheTimeout: 0,
      url: 'https://u.expo.dev/c19931e0-c086-4d69-9a71-c64aea5c6f5a',
    },
    assetBundlePatterns: ['**/*'],
    ios: {
      supportsTablet: true,
      bundleIdentifier: Env.EXPO_PUBLIC_BUNDLE_ID,
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    experiments: {
      typedRoutes: true,
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/icon/spendwise.png',
        backgroundColor: '#ffffff',
      },
      package: Env.EXPO_PUBLIC_PACKAGE,
      blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
    },
    web: {
      favicon: './assets/icon/spendwise.png',
      bundler: 'metro',
    },
    plugins: [
      'expo-sqlite',
      [
        'expo-build-properties',
        {
          android: {
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
          },
        },
      ],
      '@react-native-community/datetimepicker',
      [
        'expo-splash-screen',
        {
          backgroundColor: '#ffffff',
          image: './assets/spendwise.png',
          imageWidth: 150,
        },
      ],
      [
        'expo-font',
        {
          ios: {
            fonts: [
              'node_modules/@expo-google-fonts/outfit/400Regular/Outfit_400Regular.ttf',
              'node_modules/@expo-google-fonts/outfit/500Medium/Outfit_500Medium.ttf',
              'node_modules/@expo-google-fonts/outfit/600SemiBold/Outfit_600SemiBold.ttf',
              'node_modules/@expo-google-fonts/outfit/700Bold/Outfit_700Bold.ttf',
            ],
          },
          android: {
            fonts: [
              {
                fontFamily: 'Outfit',
                fontDefinitions: [
                  {
                    path: 'node_modules/@expo-google-fonts/outfit/400Regular/Outfit_400Regular.ttf',
                    weight: 400,
                  },
                  {
                    path: 'node_modules/@expo-google-fonts/outfit/500Medium/Outfit_500Medium.ttf',
                    weight: 500,
                  },
                  {
                    path: 'node_modules/@expo-google-fonts/outfit/600SemiBold/Outfit_600SemiBold.ttf',
                    weight: 600,
                  },
                  {
                    path: 'node_modules/@expo-google-fonts/outfit/700Bold/Outfit_700Bold.ttf',
                    weight: 700,
                  },
                ],
              },
            ],
          },
        },
      ],
      [
        'expo-image-picker',
        {
          cameraPermission: 'Allow Spendwise to take photos of receipts.',
          photosPermission: 'Allow Spendwise to access your photos to scan receipts.',
          microphonePermission: false,
        },
      ],
      // Its default backup rules cover only shared preferences, which would drop the database
      // from the user's Android backup; withBackupRules replaces them.
      ['expo-secure-store', { configureAndroidBackup: false }],
      'expo-localization',
      [
        'expo-router',
        {
          /* headers: {
        'Cross-Origin-Embedder-Policy': 'credentialless',
        'Cross-Origin-Opener-Policy': 'same-origin',
      }, */
        },
      ],
      ['app-icon-badge', appIconBadgeConfig],
      // Keeps the three-button nav bar fully transparent. Without this, Android
      // draws a contrast scrim over it and the app's own background stops showing
      // through. (This does not relate to Stack's `navigationBarColor`, which
      // react-native-screens implements as a no-op.)
      ['expo-navigation-bar', { enforceContrast: false }],
    ],
    extra: {
      eas: {
        projectId: EAS_PROJECT_ID,
      },
    },
    runtimeVersion: {
      policy: 'appVersion',
    },
  } as ExpoConfig)))));
