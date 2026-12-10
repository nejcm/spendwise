import type { CurrencyKey } from '../features/currencies';
import type { DateFormat } from '../features/formatting/constants';

const github = 'https://github.com/nejcm/spendwise' as const;

export const config = {
  appName: 'Spendwise',
  links: {
    androidApp: 'TODO',
    iosApp: 'TODO',
    bugs: `${github}/issues` as const,
    featureSuggestions: `${github}/issues/new?template=feature-request.yml` as const,
    support: 'https://ko-fi.com/nejcm', // https://github.com/sponsors/nejcm
  },
} as const;

// System
export const DB_NAME = 'spendwise.db';

export const OPEN_AI_MODEL = 'gpt-5.4-mini';
export const ANTHROPIC_MODEL = 'claude-haiku-5-5';
export const AI_MAX_TOOL_ROUNDS = 3;

export const DEFAULT_DATE_FORMAT = 'MMM d, yyyy' satisfies DateFormat;
export const DEFAULT_CURRENCY = 'EUR' satisfies CurrencyKey; // system base currency for rates
export const DEFAULT_USER_CURRENCY = 'USD' satisfies CurrencyKey; // user default currency

export const DEFAULT_CATEGORY_ID = '_unknown';

// AI

export const OPEN_AI_API_URL = 'https://api.openai.com/v1/chat/completions';

export const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
export const ANTHROPIC_MAX_TOKENS = 16000;
