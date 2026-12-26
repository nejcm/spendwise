import type { ExpoConfig } from '@expo/config';

import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { AndroidConfig, withAndroidManifest, withAndroidStyles, withAppBuildGradle, withDangerousMod, withGradleProperties } from 'expo/config-plugins';

// Gradle properties injected on every prebuild.
// - jvmargs: prebuild/EAS builds OOM with the Gradle default heap.
// - optimizedResourceShrinking: R8's optimized resource shrinker. Not on by
//   default until AGP 9, and Play Console flags its absence as a missing
//   optimization. Drop this once Expo ships AGP 9+.
export const GRADLE_PROPERTIES: Record<string, string> = {
  'org.gradle.jvmargs': '-Xmx4096m -XX:MaxMetaspaceSize=1024m -XX:+HeapDumpOnOutOfMemoryError',
  'android.r8.optimizedResourceShrinking': 'true',
};

// Match the call expression, not the bare filename: a loose match would also
// rewrite comments or another build type, and a loose "already optimized?"
// check would skip a release block that still needs rewriting.
const DEFAULT_PROGUARD_FILE = /getDefaultProguardFile\((["'])proguard-android\.txt\1\)/g;
const OPTIMIZED_PROGUARD_FILE = 'getDefaultProguardFile("proguard-android-optimize.txt")';

/**
 * Expo's Android template pairs `minifyEnabled` with AGP's `proguard-android.txt`,
 * which carries `-dontoptimize` — so R8 shrinks and obfuscates but never runs its
 * optimization passes, which is what Play Console reports as "Optimization isn't
 * enabled". `proguard-android-optimize.txt` is the same file with those passes on.
 *
 * Throws when neither file is referenced, so an Expo upgrade that reshapes the
 * template fails the build instead of silently dropping the optimization.
 */
export function rewriteProguardFile(contents: string): string {
  const rewritten = contents.replace(DEFAULT_PROGUARD_FILE, OPTIMIZED_PROGUARD_FILE);
  if (rewritten === contents && !contents.includes('proguard-android-optimize.txt')) {
    throw new Error(
      'rewriteProguardFile: no getDefaultProguardFile("proguard-android.txt") in android/app/build.gradle - Expo\'s template changed, update plugins/android-build.ts',
    );
  }
  return rewritten;
}

export function withGradleProps(cfg: ExpoConfig): ExpoConfig {
  return withGradleProperties(cfg, (gradleConfig) => {
    for (const [key, value] of Object.entries(GRADLE_PROPERTIES)) {
      const existing = gradleConfig.modResults.find(
        (item) => item.type === 'property' && item.key === key,
      );
      if (existing && existing.type === 'property') {
        existing.value = value;
      }
      else {
        gradleConfig.modResults.push({ type: 'property', key, value });
      }
    }
    return gradleConfig;
  });
}

export function withR8Optimization(cfg: ExpoConfig): ExpoConfig {
  return withAppBuildGradle(cfg, (gradleConfig) => {
    gradleConfig.modResults.contents = rewriteProguardFile(gradleConfig.modResults.contents);
    return gradleConfig;
  });
}

const EXCLUDE_SECRETS = '<exclude domain="sharedpref" path="SecureStore.xml"/>';

// No <include>: a single one would limit the backup to just that path.
export const BACKUP_RULES: Record<string, string> = {
  'backup_rules.xml': `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
  ${EXCLUDE_SECRETS}
</full-backup-content>
`,
  'data_extraction_rules.xml': `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
    ${EXCLUDE_SECRETS}
  </cloud-backup>
  <device-transfer>
    ${EXCLUDE_SECRETS}
  </device-transfer>
</data-extraction-rules>
`,
};

/** Keeps AI keys (expo-secure-store) out of Android's backup and everything else in it. */
export function withBackupRules(cfg: ExpoConfig): ExpoConfig {
  const withFiles = withDangerousMod(cfg, ['android', (config) => {
    const dir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    mkdirSync(dir, { recursive: true });
    for (const [name, xml] of Object.entries(BACKUP_RULES)) writeFileSync(path.join(dir, name), xml);
    return config;
  }]);
  return withAndroidManifest(withFiles, (config) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
    app.$['android:fullBackupContent'] = '@xml/backup_rules';
    app.$['android:dataExtractionRules'] = '@xml/data_extraction_rules';
    return config;
  });
}

/** Sends nothing to Google backup unless the user turned it on in the app; see GoogleBackupAgent.kt. */
export function withGoogleBackupAgent(cfg: ExpoConfig): ExpoConfig {
  const withAgent = withDangerousMod(cfg, ['android', (config) => {
    const dir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/java/com/nejcm/spendwise/backup');
    mkdirSync(dir, { recursive: true });
    copyFileSync(path.join(config.modRequest.projectRoot, 'plugins/GoogleBackupAgent.kt'), path.join(dir, 'GoogleBackupAgent.kt'));
    return config;
  }]);
  return withAndroidManifest(withAgent, (config) => {
    setBackupAgent(config.modResults);
    return config;
  });
}

export function setBackupAgent(manifest: AndroidConfig.Manifest.AndroidManifest) {
  const attributes: Record<string, string | undefined> = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest).$;
  attributes['android:backupAgent'] = 'com.nejcm.spendwise.backup.GoogleBackupAgent';
  // Without this, Android expects an app with its own agent to use key-value backup and skips its files.
  attributes['android:fullBackupOnly'] = 'true';
}

/** Bar icons follow the system's day/night until JS sets them; Android 12 also re-applies these theme values when the splash screen closes. */
export function withSystemBarDefaults(cfg: ExpoConfig): ExpoConfig {
  return withAndroidStyles(cfg, (config) => {
    config.modResults = setSystemBarDefaults(config.modResults);
    return config;
  });
}

export function setSystemBarDefaults(styles: AndroidConfig.Resources.ResourceXML) {
  return ['android:windowLightStatusBar', 'android:windowLightNavigationBar'].reduce(
    (xml, name) => AndroidConfig.Styles.assignStylesValue(xml, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name,
      value: '?attr/isLightTheme',
    }),
    styles,
  );
}
