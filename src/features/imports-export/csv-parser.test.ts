import type { Account } from '@/features/accounts/types';
import type { Category } from '@/features/categories/types';
import type { ColumnMapping } from '@/features/imports-export/csv-parser';
import { autoDetectColumnMapping, COLUMN_FIELDS, csvHeaderSignature, mapRows, parseCSV } from '@/features/imports-export/csv-parser';
import { importRowToTransaction } from '@/features/imports-export/helpers';
import { createTestDb } from '@/test-utils/sqlite-db';

describe('parseCSV', () => {
  it('keeps quoted multiline fields in the same row', () => {
    const rows = parseCSV('date,note,amount,type\n2026-03-18,"Lunch\nwith team",12.34,expense');

    expect(rows).toEqual([
      ['date', 'note', 'amount', 'type'],
      ['2026-03-18', 'Lunch\nwith team', '12.34', 'expense'],
    ]);
  });
});

describe('mapRows', () => {
  it('preserves transfer rows from CSV type column', () => {
    const rows = mapRows(
      [
        ['date', 'amount', 'type', 'note'],
        ['2026-03-18', '50.00', 'transfer', 'Move to savings'],
      ],
      { date: 0, amount: 1, type: 2, note: 3, currency: null, category: null, account: null, fallbackAmount: null, fallbackCurrency: null },
      true,
    );

    expect(rows).toEqual(
      { rows: [], skipped: [{
        amount: 5000,
        date: '2026-03-18',
        note: 'Move to savings',
        rawCurrency: '',
      }] },
    );
  });

  it('keeps the sign of transfer amounts', () => {
    const result = mapRows(
      [
        ['date', 'amount', 'type', 'currency'],
        ['2026-03-18', '-50.00', 'transfer', 'EUR'],
        ['2026-03-18', '50.00', 'Transfer', 'EUR'],
      ],
      { date: 0, amount: 1, type: 2, note: null, currency: 3, category: null, account: null, fallbackAmount: null, fallbackCurrency: null },
      true,
    );

    expect(result.rows.map((r) => [r.type, r.amount])).toEqual([['transfer', -5000], ['transfer', 5000]]);
  });

  it('maps currency and category columns', () => {
    const rows = mapRows(
      [
        ['DATE', 'TYPE', 'FROM ACCOUNT', 'TO ACCOUNT/TO CATEGORY', 'AMOUNT', 'CURRENCY', 'AMOUNT 2', 'CURRENCY 2', 'TAGS', 'NOTES'],
        ['3/18/26', 'Expense', 'USD', 'Bills', '4.7', 'USD', '21', 'MYR', '', 'Youtube'],
      ],
      { date: 0, type: 1, amount: 4, currency: 5, note: 9, category: 3, account: null, fallbackAmount: null, fallbackCurrency: null },
      true,
    );

    expect(rows).toEqual(
      { rows: [{ amount: -470, categoryName: 'Bills', currency: 'USD', date: '2026-03-18', note: 'Youtube', type: 'expense', usedFallback: false }], skipped: [] },
    );
  });

  it('uses fallback amount and currency when row currency is unsupported', () => {
    const result = mapRows(
      [
        ['DATE', 'AMOUNT', 'CURRENCY', 'AMOUNT_EUR', 'CURRENCY_2', 'NOTES'],
        ['2026-03-18', '4.7', 'XYZ', '21', 'EUR', 'Youtube'],
      ],
      { date: 0, amount: 1, currency: 2, note: 5, type: null, category: null, account: null, fallbackAmount: 3, fallbackCurrency: 4 },
      true,
    );

    expect(result.skipped).toHaveLength(0);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({ amount: 2100, currency: 'EUR', usedFallback: true });
  });

  it('skips row when currency is unsupported and no fallback is configured', () => {
    const result = mapRows(
      [
        ['DATE', 'AMOUNT', 'CURRENCY', 'NOTES'],
        ['2026-03-18', '4.7', 'XYZ', 'Youtube'],
      ],
      { date: 0, amount: 1, currency: 2, note: 3, type: null, category: null, account: null, fallbackAmount: null, fallbackCurrency: null },
      true,
    );

    expect(result.rows).toHaveLength(0);
    expect(result.skipped).toHaveLength(1);
    expect(result.skipped[0]?.rawCurrency).toBe('XYZ');
  });
});

describe('autoDetectColumnMapping', () => {
  it('detects currency and category columns', () => {
    const rows = [
      ['DATE', 'TYPE', 'FROM ACCOUNT', 'TO ACCOUNT/TO CATEGORY', 'AMOUNT', 'CURRENCY', 'AMOUNT 2', 'CURRENCY 2', 'TAGS', 'NOTES'],
      ['3/18/26', 'Expense', 'USD', 'Bills', '4.7', 'USD', '21', 'MYR', '', 'Youtube'],
    ];

    const mapping = autoDetectColumnMapping(rows);

    expect(mapping.date).toBe(0);
    expect(mapping.type).toBe(1);
    expect(mapping.category).toBe(3);
    expect(mapping.amount).toBe(4);
    expect(mapping.currency).toBe(5);
    expect(mapping.note).toBe(9);
  });
});

/***
 * Example CSV:

"DATE","TYPE","FROM ACCOUNT","TO ACCOUNT/TO CATEGORY","AMOUNT","CURRENCY","AMOUNT 2","CURRENCY 2","TAGS","NOTES"
"3/19/26","Expense","USD","Other","7","USD","7","USD","","Spotify"
"3/18/26","Expense","USD","Bills","4.7","USD","21","MYR","","Youtube"
"2/16/26","Expense","USD","Rent","933.75","USD","4200","MYR","","Rent"

 */

describe('csvHeaderSignature', () => {
  it('ignores case and surrounding whitespace but keeps column order', () => {
    expect(csvHeaderSignature([' Date', 'AMOUNT '])).toBe(csvHeaderSignature(['date', 'amount']));
    expect(csvHeaderSignature(['amount', 'date'])).not.toBe(csvHeaderSignature(['date', 'amount']));
    expect(csvHeaderSignature(['note|memo'])).not.toBe(csvHeaderSignature(['note', 'memo']));
  });
});

describe('transactions column coverage', () => {
  const ACCOUNTS: Account[] = ['Checking', 'Savings'].map((name, i) => ({ id: `acc_${i}`, name, description: null, type: 'checking', currency: 'EUR', icon: null, color: null, is_archived: 0, sort_order: 0, created_at: 0, updated_at: 0 }));
  const CATEGORIES: Category[] = ['Food', 'Travel'].map((name, i) => ({ id: `cat_${i}`, name, icon: null, color: '#000000', kind: 'expense', budget: null, sort_order: 0, created_at: 0 }));
  // A new transactions column fails here until it is imported from CSV or listed as not imported.
  const MAPPED: Record<string, { field: keyof ColumnMapping; header: string; cell: string; imported: unknown }> = {
    date: { field: 'date', header: 'Date', cell: '2024-03-15', imported: Date.UTC(2024, 2, 15) / 1000 },
    amount: { field: 'amount', header: 'Amount', cell: '12.34', imported: 12.34 },
    currency: { field: 'currency', header: 'Currency', cell: 'GBP', imported: 'GBP' },
    note: { field: 'note', header: 'Note', cell: 'csv-note', imported: 'csv-note' },
    type: { field: 'type', header: 'Type', cell: 'expense', imported: 'expense' },
    category_id: { field: 'category', header: 'Category', cell: 'Travel', imported: 'cat_1' },
    account_id: { field: 'account', header: 'Account', cell: 'Savings', imported: 'acc_1' },
  };
  const NOT_FROM_CSV = ['id', 'baseAmount', 'baseCurrency', 'created_at', 'updated_at', 'merchant_name', 'merchant_logo_slug', 'location', 'transfer_id', 'is_adjustment'];

  it('maps or explicitly skips every transactions column', async () => {
    const db = await createTestDb();
    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(transactions)');
    expect(columns.map((c) => c.name).sort()).toEqual([...Object.keys(MAPPED), ...NOT_FROM_CSV].sort());
    expect(Object.values(MAPPED).map((m) => m.field).sort()).toEqual([...COLUMN_FIELDS].sort());
  });

  it('auto-detects and imports each mapped column from its header', () => {
    const entries = Object.entries(MAPPED);
    const csv = [entries.map(([, m]) => m.header), entries.map(([, m]) => m.cell)];
    const mapping = autoDetectColumnMapping(csv);
    const { rows } = mapRows(csv, mapping, true);
    const tx = importRowToTransaction(rows[0], ACCOUNTS, CATEGORIES, 'EUR');
    expect(entries.map(([column, m]) => ({ column, detected: mapping[m.field], imported: tx[column as keyof typeof tx] })))
      .toEqual(entries.map(([column, m], i) => ({ column, detected: i, imported: m.imported })));
  });
});
