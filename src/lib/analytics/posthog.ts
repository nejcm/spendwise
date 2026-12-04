import PostHog, { PostHogPersistedProperty } from 'posthog-react-native';
import { IS_WEB } from '@/lib/base';
import { getAppState, updateAppState } from '@/lib/store/store';

const apiKey = process.env.EXPO_PUBLIC_POSTHOG_API_KEY ?? '';
const host = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';

let client: PostHog | undefined;

function isAnalyticsEnabled() {
  return getAppState().analyticsEnabled ?? true;
}

/** Created on first use, and only while the user's "Share anonymous error reports" pref is on. */
function getClient(): PostHog | undefined {
  if (!isAnalyticsEnabled()) return undefined;
  if (client || apiKey.length <= 5 || IS_WEB) return client;
  try {
    client = new PostHog(apiKey, {
      host,
      personProfiles: 'never',
      disableGeoip: true,
      preloadFeatureFlags: false,
      captureAppLifecycleEvents: false,
    });
    // optedOut reads false until storage loads, so an earlier persisted opt-out must be cleared unconditionally.
    void client.optIn();
  }
  catch (e) {
    console.error('[PostHog] Failed to initialize', e);
  }
  return client;
}

export function setAnalyticsEnabled(analyticsEnabled: boolean) {
  updateAppState({ analyticsEnabled });
  const current = client;
  if (!current) return;
  if (analyticsEnabled) {
    void current.optIn();
    return;
  }
  void current.optOut();
  // The SDK flushes queued events despite opt-out (timer, AppState), so drop them once storage has loaded.
  void current.ready().then(() => {
    if (!isAnalyticsEnabled()) current.setPersistedProperty(PostHogPersistedProperty.Queue, null);
  });
}

type ErrorContext = {
  context?: string;
  boundary?: string;
  componentStack?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  failedProviders?: string[];
};
const CONTEXT_KEYS: (keyof ErrorContext)[] = ['context', 'boundary', 'componentStack', 'date', 'startDate', 'endDate', 'failedProviders'];

// Messages can carry amounts, names or AI text, so only the name, a constant-style code and stack frames leave the device.
function scrubError(error: Error): Error {
  const code = (error as { code?: unknown }).code;
  const message = typeof code === 'string' && /^[A-Z][A-Z0-9_]*$/.test(code) ? code : error.name;
  const scrubbed = new Error(message);
  scrubbed.name = error.name;
  const frames = (error.stack ?? '').split('\n').filter((line) => /^\s+at /.test(line));
  scrubbed.stack = [`${error.name}: ${message}`, ...frames].join('\n');
  return scrubbed;
}

export function captureError(error: Error, context?: ErrorContext) {
  const client = getClient();
  if (!client) return;
  const properties: Record<string, string | string[]> = {};
  for (const key of CONTEXT_KEYS) {
    const value = context?.[key];
    if (value !== undefined) properties[key] = value;
  }
  client.captureException(scrubError(error), properties);
}

export function captureEvent(...args: Parameters<PostHog['capture']>) {
  getClient()?.capture(...args);
}
