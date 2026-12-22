import i18n from 'i18next';
import { getPeriodLabel } from '@/lib/date/labels';

describe('getPeriodLabel', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 2, 15, 12));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('labels dynamic today as Today', () => {
    expect(getPeriodLabel({ mode: 'today' })).toBe('Today');
  });

  it('labels fixed nearby days relatively', () => {
    expect(getPeriodLabel({ mode: 'day', date: '2026-03-14' })).toBe('Yesterday');
    expect(getPeriodLabel({ mode: 'day', date: '2026-03-15' })).toBe('Today');
    expect(getPeriodLabel({ mode: 'day', date: '2026-03-16' })).toBe('Tomorrow');
  });

  it('labels other fixed days as a formatted date', () => {
    expect(getPeriodLabel({ mode: 'day', date: '2026-03-20' })).toBe('Mar 20, 2026');
  });

  it('puts the day first in German', async () => {
    await i18n.changeLanguage('de');
    try {
      expect(getPeriodLabel({ mode: 'day', date: '2026-03-20' })).toBe('20. März 2026');
      expect(getPeriodLabel({ mode: 'custom', startDate: '2026-03-02', endDate: '2026-03-08' })).toBe('2. März – 8. März');
    }
    finally {
      await i18n.changeLanguage('en');
    }
  });
});
