import type { Account } from '@/features/accounts/types';
import type { AiProviderType } from '@/features/ai/types';
import type { CurrencyKey } from '@/features/currencies';
import type { CurrencyFormat, DateFormat, NumberFormat } from '@/features/formatting/constants';
import type { AutoBackupInterval } from '@/features/imports-export/backup-file';
import type { ColumnMapping } from '@/features/imports-export/csv-parser';
import type { Language } from '@/features/languages/types';
import type { NotificationSettings } from '@/features/notifications/types';

import type { ThemeType } from '@/features/settings/theme';
import type { Transaction } from '@/features/transactions/types';
import type { PrimaryTabPath } from '@/lib/navigation/persistent-tab-bar';
import type { AccentType } from '@/lib/theme/accent';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_DATE_FORMAT, DEFAULT_USER_CURRENCY } from '@/config';
import { CURRENCIES_MAP } from '@/features/currencies';
import { currentPeriodSelection, setPeriodMonthStartDay } from '@/lib/date/helpers';
import { createSelectors } from '@/lib/utils';
import { getSecret, setSecret } from '../secret-storage';
import { eraseDeletedValues, mmkvStorage } from '../storage';

export type LongPressActionType = 'scan_receipt' | 'pick_from_gallery';

export type DensityType = 'default' | 'compact';

export type HomeScreenChartType = 'none' | 'balance' | 'category_spending';

export type PeriodMode = 'year' | 'month' | 'week' | 'custom' | 'all' | 'today' | 'day' | 'this-week' | 'this-month' | 'this-year';

type PeriodSelectionYear = { mode: 'year'; year: number };
export type PeriodSelectionMonth = { mode: 'month'; year: number; month: number };
export type PeriodSelectionWeek = { mode: 'week'; year: number; week: number };
type PeriodSelectionCustom = { mode: 'custom'; startDate: string; endDate: string };
type PeriodSelectionAll = { mode: 'all' };
type PeriodSelectionToday = { mode: 'today' };
type PeriodSelectionDay = { mode: 'day'; date: string };
type PeriodSelectionThisWeek = { mode: 'this-week' };
type PeriodSelectionThisMonth = { mode: 'this-month' };
type PeriodSelectionThisYear = { mode: 'this-year' };
export type PeriodSelection
  = | PeriodSelectionYear
    | PeriodSelectionMonth
    | PeriodSelectionWeek
    | PeriodSelectionCustom
    | PeriodSelectionAll
    | PeriodSelectionToday
    | PeriodSelectionDay
    | PeriodSelectionThisWeek
    | PeriodSelectionThisMonth
    | PeriodSelectionThisYear;

export type AutoBackupSettings = {
  enabled: boolean;
  interval: AutoBackupInterval;
  lastAutoBackupAt: string | null;
  retention?: number;
  lastBackupStats?: BackupStats;
};

export type BackupStats = { transactions: number; accounts: number; bytes: number };

export type AiFeature = 'chat' | 'scan' | 'insights';

export type AppState = {
  // Profile
  profile: {
    name: string;
    /** 0 = initials on `avatarColor`; otherwise an illustrated avatar id. */
    avatar: number;
    avatarColor?: string;
  };

  // Preferences
  currency: CurrencyKey;
  currencyFormat: CurrencyFormat;
  dateFormat: DateFormat;
  numberFormat: NumberFormat;
  monthStartDay: number;
  theme: ThemeType;
  colorTheme: AccentType;
  isFirstTime: boolean;
  language: Language | undefined;
  notifications: NotificationSettings;
  autoBackup: AutoBackupSettings;
  saveOnScan: boolean | undefined;
  openTxOnCreate: boolean;
  longPressAction: LongPressActionType;
  recommendationsEnabled: boolean;
  density: DensityType;
  homeScreenChart: HomeScreenChartType;
  lastPrimaryTabPath: PrimaryTabPath;
  setupChecklistHidden?: boolean;

  // Security
  lockEnabled: boolean;
  lockTimeoutMinutes: number;
  isLocked: boolean; // runtime only — not persisted
  analyticsEnabled?: boolean;

  // AI
  aiProvider: AiProviderType;
  openaiApiKey: string | undefined;
  anthropicApiKey: string | undefined;
  geminiApiKey: string | undefined;
  opencodeApiKey: string | undefined;
  aiFeatures?: Partial<Record<AiFeature, boolean>>;

  // Other
  lastUsed: {
    currencies: CurrencyKey[];
  };

  // Form preferences
  formPrefs: {
    transactionForm: Partial<Pick<Transaction, 'type' | 'currency' | 'category_id' | 'account_id'>>;
    accountForm: Partial<Pick<Account, 'type' | 'currency'>>;
  };

  // Period preference
  periodSelection: PeriodSelection;

  // CSV column mappings by header signature, most recent first
  csvMappings: { signature: string; mapping: ColumnMapping }[];
};

function getLocaleCurrency(): CurrencyKey {
  const code = getLocales()[0]?.currencyCode;
  return code && code in CURRENCIES_MAP ? code as CurrencyKey : DEFAULT_USER_CURRENCY;
}

function getLocaleNumberFormat(): NumberFormat {
  return getLocales()[0]?.decimalSeparator === ',' ? 'comma-space' : 'stop-space';
}

function getLocaleDateFormat(): DateFormat {
  return getLocales()[0]?.languageCode === 'de' ? 'dd.MM.yyyy' : DEFAULT_DATE_FORMAT;
}

function getLocaleCurrencyFormat(currency: CurrencyKey): CurrencyFormat {
  try {
    const sample = new Intl.NumberFormat(getLocales()[0]?.languageTag, { style: 'currency', currency }).format(1);
    return /^\d/.test(sample) ? 'symbol-after' : 'symbol-before';
  }
  catch {
    return 'symbol-after';
  }
}

function getDefaultState(): AppState {
  const currency = getLocaleCurrency();
  return {
    profile: {
      name: '',
      avatar: 0,
    },
    currency,
    currencyFormat: getLocaleCurrencyFormat(currency),
    dateFormat: getLocaleDateFormat(),
    numberFormat: getLocaleNumberFormat(),
    monthStartDay: 1,
    theme: 'system',
    colorTheme: 'spendwise',
    isFirstTime: true,
    language: undefined,
    saveOnScan: undefined,
    openTxOnCreate: false,
    longPressAction: 'scan_receipt',
    recommendationsEnabled: true,
    density: 'default',
    homeScreenChart: 'balance',
    lastPrimaryTabPath: '/',
    lockEnabled: false,
    lockTimeoutMinutes: 1,
    isLocked: false,

    aiProvider: 'openai',
    openaiApiKey: undefined,
    anthropicApiKey: undefined,
    geminiApiKey: undefined,
    opencodeApiKey: undefined,
    aiFeatures: undefined,

    notifications: {
      budgetAlerts: true,
      recommendations: true,
      upcomingBills: true,
      upcomingBillsDays: 1,
      lowBalance: true,
      lowBalanceThresholdCents: 10000,
      weeklyDigest: false,
    },
    autoBackup: {
      enabled: false,
      interval: 'daily',
      lastAutoBackupAt: null,
      retention: 5,
    },
    lastUsed: {
      currencies: [currency],
    },
    formPrefs: {
      transactionForm: {},
      accountForm: {},
    },
    periodSelection: currentPeriodSelection(),
    csvMappings: [],
  };
}

const API_KEY_FIELDS = ['openaiApiKey', 'anthropicApiKey', 'geminiApiKey', 'opencodeApiKey'] as const;
type ApiKeyField = (typeof API_KEY_FIELDS)[number];

// Keys secure storage refused: they stay in the settings file and are retried on the next launch.
const unmovedKeys = new Set<ApiKeyField>();
let hasKeyTraces = false;

function moveKey(field: ApiKeyField, key: string) {
  try {
    setSecret(field, key);
    if (getSecret(field) !== key) throw new Error('Stored value does not match');
    unmovedKeys.delete(field);
    hasKeyTraces = true;
  }
  catch (e) {
    unmovedKeys.add(field);
    console.error('[AppStore] Failed to move an API key to secure storage', e);
  }
}

// The iOS keychain outlives an uninstall, so a fresh install must not pick up the old key.
function forgetSecret(field: ApiKeyField) {
  try {
    if (getSecret(field)) setSecret(field);
  }
  catch (e) {
    console.error('[AppStore] Failed to clear an API key from a previous install', e);
  }
}

const _useAppStore = create<AppState>()(
  persist(
    (_set) => (getDefaultState()),
    {
      name: 'app-storage',
      version: 3,
      storage: createJSONStorage(() => mmkvStorage),
      migrate: (persisted, version) => {
        const state = persisted as Record<string, unknown>;
        if (version < 2) {
          if (state.homeScreenChart === 'monthly_spending') state.homeScreenChart = 'balance';
          state.openTxOnCreate ??= true;
        }
        if (version < 3) hasKeyTraces = true;
        return state as AppState;
      },
      merge: (persisted, current) => {
        const saved = persisted as Partial<AppState> | undefined;
        const state = { ...current, ...saved };
        for (const field of API_KEY_FIELDS) {
          const key = saved?.[field];
          if (key) moveKey(field, key);
          else if (!saved) forgetSecret(field);
          state[field] = key || (saved && getSecret(field));
        }
        return state;
      },
      partialize: ({ isLocked: _, ...rest }) => {
        for (const field of API_KEY_FIELDS) {
          if (!unmovedKeys.has(field)) delete rest[field];
        }
        return rest as AppState;
      },
    },
  ),
);

function eraseKeyTraces() {
  if (!hasKeyTraces) return;
  hasKeyTraces = false;
  _useAppStore.setState({});
  eraseDeletedValues();
}
eraseKeyTraces();

export const useAppStore = createSelectors(_useAppStore);

setPeriodMonthStartDay(_useAppStore.getState().monthStartDay);
_useAppStore.subscribe((state) => setPeriodMonthStartDay(state.monthStartDay));

function saveApiKey(field: ApiKeyField, key: string | undefined) {
  setSecret(field, key);
  if (unmovedKeys.delete(field)) hasKeyTraces = true;
  updateAppState({ [field]: key });
  eraseKeyTraces();
}

export function clearAppStore() {
  for (const field of API_KEY_FIELDS) saveApiKey(field, undefined);
  return _useAppStore.setState(getDefaultState());
}

// Selectors
export const getAppState = () => _useAppStore.getState();

export function updateAppState(state: Partial<AppState> | ((prev: AppState) => Partial<AppState>)) {
  return _useAppStore.setState((prev) => ({ ...prev, ...(typeof state === 'function' ? state(prev) : state) }));
};
export function updateProfile(profile: Partial<AppState['profile']>) {
  return updateAppState((prev) => ({ profile: { ...prev.profile, ...profile } }));
}
export const selectProfile = (state: AppState) => state.profile;

// Preference actions
export function hideSetupChecklist() {
  return updateAppState({ setupChecklistHidden: true });
}
export function setCurrency(currency: CurrencyKey) {
  return updateAppState({ currency: currency.length > 0 ? currency : DEFAULT_USER_CURRENCY });
}

export function setCurrencyFormat(currencyFormat: AppState['currencyFormat']) {
  return updateAppState({ currencyFormat });
}

export function setDateFormat(dateFormat: AppState['dateFormat']) {
  return updateAppState({ dateFormat });
}

export function setNumberFormat(numberFormat: AppState['numberFormat']) {
  return updateAppState({ numberFormat });
}

export function setMonthStartDay(monthStartDay: number) {
  const { periodSelection } = getAppState();
  const current = currentPeriodSelection();
  const wasCurrentMonth = periodSelection.mode === 'month' && periodSelection.year === current.year && periodSelection.month === current.month;
  updateAppState({ monthStartDay });
  if (wasCurrentMonth) setPeriodSelection(currentPeriodSelection());
}

export function setTheme(theme: ThemeType) {
  return updateAppState({ theme });
}

export function setAccentColor(colorTheme: AccentType) {
  return updateAppState({ colorTheme });
}

export function setLastPrimaryTabPath(lastPrimaryTabPath: PrimaryTabPath) {
  return updateAppState({ lastPrimaryTabPath });
}

export function setIsFirstTime(isFirstTime: boolean) {
  return updateAppState({ isFirstTime });
}

export function setLanguage(language: Language) {
  return updateAppState({ language });
}

// AI actions
export function setAiProvider(aiProvider: AppState['aiProvider']) {
  return updateAppState({ aiProvider });
}

export function setOpenaiApiKey(openaiApiKey: string | undefined) {
  saveApiKey('openaiApiKey', openaiApiKey);
}

export function setAnthropicApiKey(anthropicApiKey: string | undefined) {
  saveApiKey('anthropicApiKey', anthropicApiKey);
}

export function setGeminiApiKey(key: string | undefined) {
  saveApiKey('geminiApiKey', key);
}

export function setOpencodeApiKey(key: string | undefined) {
  saveApiKey('opencodeApiKey', key);
}

export function selectAiApiKey(state: AppState, provider = state.aiProvider) {
  return state[`${provider}ApiKey`]?.trim();
}

export function selectIsAiEnabled(state: AppState) {
  return Boolean(selectAiApiKey(state));
}

/** A key is saved and the feature isn't switched off in AI settings (missing = on). */
export function selectIsAiFeatureOn(feature: AiFeature) {
  return (state: AppState) => selectIsAiEnabled(state) && state.aiFeatures?.[feature] !== false;
}

export function setAiFeature(feature: AiFeature, on: boolean) {
  return updateAppState((prev) => ({ aiFeatures: { ...prev.aiFeatures, [feature]: on } }));
}

// Security actions
export function setLockEnabled(lockEnabled: boolean) {
  return updateAppState({ lockEnabled });
}

export function setIsLocked(isLocked: boolean) {
  return updateAppState({ isLocked });
}

export function setLockTimeoutMinutes(lockTimeoutMinutes: number) {
  return updateAppState({ lockTimeoutMinutes });
}

// Period selection actions
export function setPeriodSelection(periodSelection: PeriodSelection) {
  return updateAppState({ periodSelection });
}

export function addLastUsedCurrency(currency: CurrencyKey) {
  return _useAppStore.setState((prev) => {
    const existing = prev.lastUsed.currencies ?? [];
    const deduped = [currency, ...existing.filter((c) => c !== currency)].slice(0, 5);
    return {
      ...prev,
      lastUsed: {
        ...prev.lastUsed,
        currencies: deduped,
      },
    };
  });
}

const MAX_CSV_MAPPINGS = 10;
export function saveCsvMapping(signature: string, mapping: ColumnMapping) {
  return updateAppState((prev) => ({
    csvMappings: [{ signature, mapping }, ...prev.csvMappings.filter((m) => m.signature !== signature)].slice(0, MAX_CSV_MAPPINGS),
  }));
}
export function getCsvMapping(signature: string): ColumnMapping | undefined {
  return getAppState().csvMappings.find((m) => m.signature === signature)?.mapping;
}

// Form preference actions
function updateFormPrefs(prefs: Partial<AppState['formPrefs']>) {
  return updateAppState((prev) => ({ formPrefs: { ...prev.formPrefs, ...prefs } }));
}
export function setTransactionFormPrefs(prefs: AppState['formPrefs']['transactionForm']) {
  return updateFormPrefs({ transactionForm: prefs });
}

export function setAccountFormPrefs(prefs: AppState['formPrefs']['accountForm']) {
  return updateFormPrefs({ accountForm: prefs });
}
export const selectTransactionFormPrefs = (state: AppState) => state.formPrefs.transactionForm;
export const selectAccountFormPrefs = (state: AppState) => state.formPrefs.accountForm;

// Notifications actions
export function updateNotifications(notifications: Partial<AppState['notifications']>) {
  return updateAppState((prev) => ({ notifications: { ...prev.notifications, ...notifications } }));
}

export function updateAutoBackup(partial: Partial<AutoBackupSettings>) {
  return updateAppState((prev) => ({ autoBackup: { ...prev.autoBackup, ...partial } }));
}
