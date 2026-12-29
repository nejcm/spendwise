import type { MMKV } from 'react-native-mmkv';
import type { getAppState } from './store';
import type { ColumnMapping } from '@/features/imports-export/csv-parser';
import { getLocales } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import { createMMKV } from 'react-native-mmkv';
import { storage } from '@/lib/storage';
import { clearAppStore, getCsvMapping, saveCsvMapping, selectIsAiEnabled, selectIsAiFeatureOn, setAiProvider, setGeminiApiKey, setLastPrimaryTabPath, setMonthStartDay, setOpenaiApiKey, setOpencodeApiKey, setPeriodSelection, useAppStore } from './store';

describe('app store selectors', () => {
  it('enables AI only when the active provider has a saved key', () => {
    const baseState = useAppStore.getState();

    expect(selectIsAiEnabled({
      ...baseState,
      aiProvider: 'openai',
      openaiApiKey: 'sk-openai',
      anthropicApiKey: undefined,
    })).toBe(true);
    expect(selectIsAiEnabled({
      ...baseState,
      aiProvider: 'openai',
      openaiApiKey: undefined,
      anthropicApiKey: 'sk-anthropic',
    })).toBe(false);
    expect(selectIsAiEnabled({
      ...baseState,
      aiProvider: 'anthropic',
      openaiApiKey: 'sk-openai',
      anthropicApiKey: '   ',
    })).toBe(false);
  });

  it('treats an AI feature as on until it is switched off, and off without a key', () => {
    const withKey = { ...useAppStore.getState(), aiProvider: 'openai' as const, openaiApiKey: 'sk-openai' };

    expect(selectIsAiFeatureOn('scan')(withKey)).toBe(true);
    expect(selectIsAiFeatureOn('scan')({ ...withKey, aiFeatures: { chat: false } })).toBe(true);
    expect(selectIsAiFeatureOn('chat')({ ...withKey, aiFeatures: { chat: false } })).toBe(false);
    expect(selectIsAiFeatureOn('chat')({ ...withKey, openaiApiKey: undefined })).toBe(false);
  });
});

describe('app store actions', () => {
  beforeEach(() => {
    clearAppStore();
    jest.mocked(storage.set).mockClear();
    jest.mocked(storage.getString).mockReset();
  });

  it('uses the new-install defaults', () => {
    const state = useAppStore.getState();
    expect(state.homeScreenChart).toBe('balance');
    expect(state.openTxOnCreate).toBe(false);
    expect(state.notifications).toMatchObject({ upcomingBillsDays: 1, lowBalance: true, lowBalanceThresholdCents: 10000 });
    expect(state.autoBackup.retention).toBe(5);
  });

  it('takes new-install formats from the device locale', () => {
    const formats = () => {
      clearAppStore();
      const { currency, currencyFormat, dateFormat, numberFormat } = useAppStore.getState();
      return { currency, currencyFormat, dateFormat, numberFormat };
    };
    const enLocales = getLocales();
    expect(formats()).toEqual({ currency: 'USD', currencyFormat: 'symbol-before', dateFormat: 'MMM d, yyyy', numberFormat: 'stop-space' });

    jest.mocked(getLocales).mockReturnValue([{ ...enLocales[0], languageTag: 'de-DE', languageCode: 'de', decimalSeparator: ',', currencyCode: 'EUR' }]);
    try {
      expect(formats()).toEqual({ currency: 'EUR', currencyFormat: 'symbol-after', dateFormat: 'dd.MM.yyyy', numberFormat: 'comma-space' });
    }
    finally {
      jest.mocked(getLocales).mockReturnValue(enLocales);
    }
  });

  it('stores the last primary tab path', () => {
    setLastPrimaryTabPath('/transactions');
    expect(useAppStore.getState().lastPrimaryTabPath).toBe('/transactions');
  });

  it('restores the selected Period', async () => {
    setPeriodSelection({ mode: 'today' });
    const persisted = jest.mocked(storage.set).mock.calls.at(-1)?.[1] as string;

    clearAppStore();
    jest.mocked(storage.getString).mockReturnValue(persisted);
    await useAppStore.persist.rehydrate();

    expect(useAppStore.getState().periodSelection).toEqual({ mode: 'today' });
  });

  it('keeps the current month selected when the month start day moves', () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 2, 12) });
    setPeriodSelection({ mode: 'month', year: 2026, month: 11 });
    setMonthStartDay(25);
    expect(useAppStore.getState().periodSelection).toEqual({ mode: 'month', year: 2026, month: 10 });

    setPeriodSelection({ mode: 'month', year: 2026, month: 3 });
    setMonthStartDay(1);
    expect(useAppStore.getState().periodSelection).toEqual({ mode: 'month', year: 2026, month: 3 });
    jest.useRealTimers();
  });
});

describe('app store persist migration', () => {
  beforeEach(() => {
    clearAppStore();
    jest.mocked(storage.getString).mockReset();
  });

  async function rehydrateFrom(state: Record<string, unknown>, version: number) {
    jest.mocked(storage.getString).mockReturnValue(JSON.stringify({ state, version }));
    await useAppStore.persist.rehydrate();
    return useAppStore.getState();
  }

  const v1Notifications = {
    budgetAlerts: false,
    recommendations: true,
    upcomingBills: true,
    upcomingBillsDays: 7,
    lowBalance: false,
    lowBalanceThresholdCents: 5000,
    weeklyDigest: false,
  };
  const v1AutoBackup = { enabled: true, interval: 'weekly', lastAutoBackupAt: null };

  it('maps monthly_spending to balance and keeps every other v1 preference', async () => {
    const state = await rehydrateFrom({
      homeScreenChart: 'monthly_spending',
      isFirstTime: false,
      openaiApiKey: 'sk-openai',
      anthropicApiKey: 'sk-anthropic',
      aiProvider: 'anthropic',
      openTxOnCreate: true,
      notifications: v1Notifications,
      autoBackup: v1AutoBackup,
      currency: 'CHF',
    }, 1);

    expect(state.homeScreenChart).toBe('balance');
    expect(state.isFirstTime).toBe(false);
    expect(state.openaiApiKey).toBe('sk-openai');
    expect(state.anthropicApiKey).toBe('sk-anthropic');
    expect(state.aiProvider).toBe('anthropic');
    expect(state.openTxOnCreate).toBe(true);
    expect(state.notifications).toEqual(v1Notifications);
    expect(state.autoBackup).toEqual(v1AutoBackup);
    expect(state.currency).toBe('CHF');
  });

  it('keeps persisted v2 notification settings instead of the new-install defaults', async () => {
    const state = await rehydrateFrom({ notifications: { global: true, budgetAlerts: false } }, 2);
    expect(state.notifications).toEqual({ global: true, budgetAlerts: false });
  });

  it('keeps a non-default v1 chart choice', async () => {
    expect((await rehydrateFrom({ homeScreenChart: 'category_spending' }, 1)).homeScreenChart).toBe('category_spending');
    expect((await rehydrateFrom({ homeScreenChart: 'none' }, 1)).homeScreenChart).toBe('none');
  });

  it('keeps the old openTxOnCreate default for v1 state saved before the key existed', async () => {
    expect((await rehydrateFrom({ isFirstTime: false }, 1)).openTxOnCreate).toBe(true);
    expect((await rehydrateFrom({ openTxOnCreate: false }, 1)).openTxOnCreate).toBe(false);
  });
});

describe('aI key storage', () => {
  const lastPersisted = () => jest.mocked(storage.set).mock.calls.at(-1)?.[1] as string;

  beforeEach(() => {
    clearAppStore();
    jest.mocked(storage.getString).mockReset();
    jest.mocked(storage.set).mockClear();
  });

  it.each([
    ['gemini', setGeminiApiKey],
    ['opencode', setOpencodeApiKey],
  ] as const)('stores the %s key securely and clears it independently', async (provider: 'gemini' | 'opencode', setKey: typeof setGeminiApiKey) => {
    setOpenaiApiKey('other');
    setAiProvider(provider);
    expect(selectIsAiEnabled(useAppStore.getState())).toBe(false);
    setKey('private-key');
    expect(selectIsAiEnabled(useAppStore.getState())).toBe(true);
    expect(lastPersisted()).not.toContain('private-key');
    expect(SecureStore.getItem(`${provider}ApiKey`)).toBe('private-key');
    setKey(undefined);
    jest.mocked(storage.getString).mockReturnValue(lastPersisted());
    await useAppStore.persist.rehydrate();
    expect(selectIsAiEnabled(useAppStore.getState())).toBe(false);
    expect(useAppStore.getState().openaiApiKey).toBe('other');
  });

  it('keeps the key out of the persisted settings and reads it back after a restart', async () => {
    setOpenaiApiKey('sk-openai');
    const persisted = lastPersisted();
    expect(persisted).not.toContain('sk-openai');

    useAppStore.setState({ openaiApiKey: undefined });
    jest.mocked(storage.getString).mockReturnValue(persisted);
    await useAppStore.persist.rehydrate();
    expect(useAppStore.getState().openaiApiKey).toBe('sk-openai');
  });

  it('stays removed after a restart', async () => {
    setOpenaiApiKey('sk-openai');
    setOpenaiApiKey(undefined);
    jest.mocked(storage.getString).mockReturnValue(lastPersisted());
    await useAppStore.persist.rehydrate();
    expect(useAppStore.getState().openaiApiKey).toBeUndefined();
  });

  it.each(['openaiApiKey', 'geminiApiKey', 'opencodeApiKey'] as const)('moves legacy %s and strips it from the settings', async (field: 'openaiApiKey' | 'geminiApiKey' | 'opencodeApiKey') => {
    jest.mocked(storage.getString).mockReturnValue(JSON.stringify({ state: { currency: 'CHF', [field]: 'sk-old' }, version: 2 }));
    await useAppStore.persist.rehydrate();

    expect(SecureStore.getItem(field)).toBe('sk-old');
    expect(useAppStore.getState()).toMatchObject({ [field]: 'sk-old', currency: 'CHF' });
    expect(lastPersisted()).not.toContain('sk-old');
  });

  describe('across launches', () => {
    const settings = new Map<string, string>();
    const secrets = new Map<string, string>();
    const getItem = jest.mocked(SecureStore.getItem);
    const setItem = jest.mocked(SecureStore.setItem);
    const trim = jest.fn();
    const original = { getItem: getItem.getMockImplementation()!, setItem: setItem.getMockImplementation()!, createMMKV: jest.mocked(createMMKV).getMockImplementation()! };

    function launch() {
      let launched!: { getAppState: typeof getAppState; setOpenaiApiKey: typeof setOpenaiApiKey; setLastPrimaryTabPath: typeof setLastPrimaryTabPath };
      jest.isolateModules(() => {
        launched = require('./store');
      });
      return launched;
    }
    const saveV2 = (state: object) => settings.set('app-storage', JSON.stringify({ state, version: 2 }));

    beforeEach(() => {
      settings.clear();
      secrets.clear();
      trim.mockReset();
      getItem.mockImplementation((key) => secrets.get(key) ?? null);
      setItem.mockImplementation((key, value) => void secrets.set(key, value));
      jest.mocked(createMMKV).mockImplementation(() => ({
        getString: (key: string) => settings.get(key),
        set: (key: string, value: string) => void settings.set(key, value),
        remove: (key: string) => settings.delete(key),
        trim,
      }) as unknown as MMKV);
      jest.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => {
      jest.mocked(console.error).mockRestore();
      getItem.mockImplementation(original.getItem);
      setItem.mockImplementation(original.setItem);
      jest.mocked(createMMKV).mockImplementation(original.createMMKV);
    });

    it('erases the old key from the settings file once, after saving without it', () => {
      saveV2({ openaiApiKey: 'sk-old' });
      const savedAtTrim: (string | undefined)[] = [];
      trim.mockImplementation(() => savedAtTrim.push(settings.get('app-storage')));

      expect(launch().getAppState().openaiApiKey).toBe('sk-old');
      expect(savedAtTrim).toHaveLength(2);
      expect(savedAtTrim[0]).not.toContain('sk-old');
      expect([...settings.keys()]).toEqual(['app-storage']);

      launch();
      expect(savedAtTrim).toHaveLength(2);
    });

    it.each([
      ['throws', () => {
        throw new Error('keystore');
      }],
      ['silently drops the value', () => {}],
    ])('keeps the key and retries on the next launch when secure storage %s', (_: string, refuse: () => void) => {
      saveV2({ openaiApiKey: 'sk-old' });
      setItem.mockImplementation(refuse);
      const first = launch();
      first.setLastPrimaryTabPath('/transactions');
      expect(first.getAppState().openaiApiKey).toBe('sk-old');
      expect(settings.get('app-storage')).toContain('sk-old');

      setItem.mockImplementation((key, value) => void secrets.set(key, value));
      trim.mockClear();
      expect(launch().getAppState().openaiApiKey).toBe('sk-old');
      expect(secrets.get('openaiApiKey')).toBe('sk-old');
      expect(settings.get('app-storage')).not.toContain('sk-old');
      expect(trim).toHaveBeenCalled();
      expect(launch().getAppState().openaiApiKey).toBe('sk-old');
    });

    it('does not bring back a key that was removed while it was waiting to be moved', () => {
      saveV2({ openaiApiKey: 'sk-old' });
      setItem.mockImplementationOnce(() => {
        throw new Error('keystore');
      });
      launch().setOpenaiApiKey(undefined);
      expect(settings.get('app-storage')).not.toContain('sk-old');
      expect(launch().getAppState().openaiApiKey).toBeUndefined();
    });

    it.each(['openaiApiKey', 'geminiApiKey', 'opencodeApiKey'] as const)('ignores and clears %s left by a previous install', (field: 'openaiApiKey' | 'geminiApiKey' | 'opencodeApiKey') => {
      secrets.set(field, 'sk-previous');
      expect(launch().getAppState()[field]).toBeUndefined();
      expect(secrets.get(field)).toBe('');
    });
  });

  it('does not report a key as saved when secure storage refuses it', () => {
    jest.mocked(SecureStore.setItem).mockImplementationOnce(() => {
      throw new Error('keystore');
    });
    expect(() => setOpenaiApiKey('sk-openai')).toThrow('keystore');
    expect(useAppStore.getState().openaiApiKey).toBeUndefined();
  });
});

const mapping = (date: number): ColumnMapping => ({ date, amount: 1, currency: null, note: null, type: null, category: null, account: null, fallbackAmount: null, fallbackCurrency: null });

describe('csv mappings', () => {
  beforeEach(() => clearAppStore());

  it('returns the saved mapping for a header signature', () => {
    saveCsvMapping('date|amount', mapping(0));
    expect(getCsvMapping('date|amount')).toEqual(mapping(0));
    expect(getCsvMapping('amount|date')).toBeUndefined();
  });

  it('replaces the mapping for an existing signature', () => {
    saveCsvMapping('date|amount', mapping(0));
    saveCsvMapping('date|amount', mapping(2));
    expect(getCsvMapping('date|amount')).toEqual(mapping(2));
  });

  it('keeps only the 10 most recently used signatures', () => {
    for (let i = 0; i < 11; i++) saveCsvMapping(`sig-${i}`, mapping(i));
    saveCsvMapping('sig-1', mapping(1));
    saveCsvMapping('sig-11', mapping(11));
    expect(getCsvMapping('sig-0')).toBeUndefined();
    expect(getCsvMapping('sig-2')).toBeUndefined();
    expect(getCsvMapping('sig-1')).toEqual(mapping(1));
    expect(getCsvMapping('sig-11')).toEqual(mapping(11));
  });
});
