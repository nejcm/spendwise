import type { PeriodSelection } from '@/lib/store/store';
import { endOfISOWeek, format, isToday, isTomorrow, isYesterday, parseISO, setISOWeek, startOfISOWeek, startOfYear } from 'date-fns';
import i18n from 'i18next';
import { translate } from '../i18n';
import { currentPeriodSelection } from './helpers';

const DAY_FIRST: Record<string, string> = {
  'MMM d': 'd. MMM',
  'MMMM d': 'd. MMMM',
  'EEE MMM d': 'EEE d. MMM',
  'EEE, MMM d': 'EEE, d. MMM',
  'EEEE, MMM d': 'EEEE, d. MMM',
  'MMM d, HH:mm': 'd. MMM, HH:mm',
  'MMM d, yyyy': 'd. MMM yyyy',
};

/** A fixed month-day pattern in the UI language's order: German reads "22. Dez.", not "Dez. 22". */
export function localDateFormat(pattern: string): string {
  return i18n.resolvedLanguage === 'de' ? DAY_FIRST[pattern] ?? pattern : pattern;
}

/** `monthFormat` lets compact controls show e.g. "Nov 2026". */
export function getPeriodLabel(selection: PeriodSelection, monthFormat = 'MMMM yyyy'): string {
  const now = new Date();

  switch (selection.mode) {
    case 'today':
      return translate('common.today');
    case 'day': {
      const day = parseISO(selection.date);
      if (isToday(day)) return translate('common.today');
      if (isYesterday(day)) return translate('common.yesterday');
      if (isTomorrow(day)) return translate('common.tomorrow');
      return format(day, localDateFormat('MMM d, yyyy'));
    }
    case 'this-week': {
      const weekStart = startOfISOWeek(now);
      const weekEnd = endOfISOWeek(now);
      return `${format(weekStart, localDateFormat('MMM d'))} – ${format(weekEnd, localDateFormat('MMM d'))}`;
    }
    case 'this-month':
      return getPeriodLabel(currentPeriodSelection(), monthFormat);
    case 'this-year':
      return String(currentPeriodSelection().year);
    case 'year':
      return String(selection.year);
    case 'month': {
      const d = new Date(selection.year, selection.month - 1, 1);
      return format(d, monthFormat);
    }
    case 'week': {
      const weekStart = startOfISOWeek(setISOWeek(startOfYear(new Date(selection.year, 0, 4)), selection.week));
      const weekEnd = endOfISOWeek(weekStart);
      return `${format(weekStart, localDateFormat('MMM d'))} – ${format(weekEnd, localDateFormat('MMM d'))}`;
    }
    case 'custom': {
      const start = parseISO(selection.startDate);
      const end = parseISO(selection.endDate);
      if (start.getFullYear() === end.getFullYear()) {
        return `${format(start, localDateFormat('MMM d'))} – ${format(end, localDateFormat('MMM d'))}`;
      }
      return `${format(start, localDateFormat('MMM d, yyyy'))} – ${format(end, localDateFormat('MMM d, yyyy'))}`;
    }
    case 'all':
      return translate('common.all-time');
  }
}
