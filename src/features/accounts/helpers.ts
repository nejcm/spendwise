import type { AccountType, AccountWithBalance } from './types';
import { buildDailyBalances } from '@/features/home/helpers';

const DAY = 86_400;

type BalanceSeries = { opening: number; adjusted: number; deltas: { date: number; delta: number }[] };

export type BalanceSummary = {
  values: number[];
  start: number;
  lastDay: number;
  opening: number;
  /** Change over the period, opening-balance entries excluded. */
  net: number;
  /** Balance at the end of the period, future-dated rows included. */
  closing: number;
};

/** Undefined bounds mean all time: the line then starts on the first transaction day. */
export function summarizeBalance(series: BalanceSeries, startDate: number | undefined, endDate: number | undefined, today: number): BalanceSummary {
  const firstDate = series.deltas[0]?.date;
  const start = startDate ?? (firstDate === undefined ? today : Math.floor(firstDate / DAY) * DAY);
  const lastDay = endDate === undefined ? today : Math.min(today, endDate - DAY);
  const values = buildDailyBalances(series.opening, series.deltas, start, lastDay);
  return {
    values,
    start,
    lastDay,
    opening: series.opening,
    net: series.deltas.reduce((sum, { delta }) => sum + delta, 0) - series.adjusted,
    closing: series.deltas.reduce((sum, { delta }) => sum + delta, series.opening),
  };
}

/** Shares of assets plus debts: assets by type, largest first, then all debts as one `debt` share. */
export function allocationByType(accounts: Pick<AccountWithBalance, 'type' | 'baseBalance'>[]): { type: AccountType | 'debt'; share: number }[] {
  const totals = new Map<AccountType, number>();
  let debt = 0;
  for (const { type, baseBalance } of accounts) {
    if (baseBalance > 0) totals.set(type, (totals.get(type) ?? 0) + baseBalance);
    else debt -= baseBalance;
  }
  const sum = [...totals.values()].reduce((a, b) => a + b, debt);
  if (sum === 0) return [];
  const assets = [...totals].map(([type, total]) => ({ type, share: total / sum })).sort((a, b) => b.share - a.share);
  return debt > 0 ? [...assets, { type: 'debt' as const, share: debt / sum }] : assets;
}
