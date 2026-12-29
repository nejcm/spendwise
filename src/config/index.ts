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

export const OPEN_AI_MODEL = 'gpt-6-luna';
export const ANTHROPIC_MODEL = 'claude-sonnet-5-6';
export const GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const OPENCODE_MODEL = 'deepseek-v4.1-flash';
export const AI_MAX_TOOL_ROUNDS = 3;

export const DEFAULT_DATE_FORMAT = 'MMM d, yyyy' satisfies DateFormat;
export const DEFAULT_CURRENCY = 'EUR' satisfies CurrencyKey; // system base currency for rates
export const DEFAULT_USER_CURRENCY = 'USD' satisfies CurrencyKey; // user default currency

export const DEFAULT_CATEGORY_ID = '_unknown';

// AI

export const OPEN_AI_API_URL = 'https://api.openai.com/v1/chat/completions';
export const OPEN_AI_RESPONSES_URL = 'https://api.openai.com/v1/responses';

export const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
export const ANTHROPIC_MAX_TOKENS = 16000;

export const GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
// Go subscription endpoint; Console API keys use it while the workspace has Go.
export const OPENCODE_API_URL = 'https://opencode.ai/inference/go/openai/v1/chat/completions';
