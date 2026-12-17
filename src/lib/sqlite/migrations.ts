import type { SQLiteDatabase } from 'expo-sqlite';
import { inferMerchantLogoSlug } from '@/features/transactions/merchant-logo/infer';
import { logger } from '../logger';
import { seedDefaults } from './seed';

export const BACKFILL_CATEGORY_KIND_SQL = `
  UPDATE categories SET kind = 'income'
  WHERE id <> '_unknown'
    AND CASE
      WHEN EXISTS (SELECT 1 FROM transactions t WHERE t.category_id = categories.id AND t.type IN ('income','expense'))
        THEN (SELECT COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.baseAmount ELSE 0 END), 0)
                   > COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.baseAmount ELSE 0 END), 0)
              FROM transactions t WHERE t.category_id = categories.id)
      ELSE id IN ('cat_salary','cat_freelance','cat_investment','cat_other_income')
        OR EXISTS (SELECT 1 FROM recurring_rules r WHERE r.category_id = categories.id AND r.type = 'income')
    END;
`;

/**
 * Runs on first open. Sets WAL mode and runs schema migrations via PRAGMA user_version.
 */
export async function migrateDb(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentDbVersion = row?.user_version ?? 0;
  logger.withEnv('production')?.info('DB version: ', currentDbVersion);

  await db.execAsync('PRAGMA journal_mode = \'wal\'');
  await db.execAsync('PRAGMA foreign_keys = ON');

  if (currentDbVersion < 1) {
    await db.execAsync(`
        CREATE TABLE IF NOT EXISTS _meta (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT
        );
      `);

    await db.execAsync(`
        CREATE TABLE IF NOT EXISTS accounts (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          description TEXT,
          type TEXT NOT NULL CHECK(type IN ('cash','checking','savings','credit_card','investment','other')),
          currency TEXT NOT NULL DEFAULT 'EUR',
          budget INTEGER,
          icon TEXT,
          color TEXT,
          is_archived INTEGER NOT NULL DEFAULT 0,
          sort_order INTEGER NOT NULL DEFAULT 999999,
          created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
          updated_at INTEGER NOT NULL DEFAULT (strftime('%s','now'))
        );

        CREATE INDEX IF NOT EXISTS idx_accounts_active_sort
          ON accounts(is_archived, sort_order, id);

        CREATE TABLE IF NOT EXISTS categories (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          icon TEXT,
          color TEXT NOT NULL,
          budget INTEGER,
          sort_order INTEGER NOT NULL DEFAULT 999999,
          created_at INTEGER NOT NULL DEFAULT (strftime('%s','now'))
        );

        CREATE TABLE IF NOT EXISTS transactions (
          id TEXT PRIMARY KEY NOT NULL,
          account_id TEXT NOT NULL REFERENCES accounts(id),
          category_id TEXT REFERENCES categories(id),
          type TEXT NOT NULL CHECK(type IN ('income','expense','transfer')),
          amount INTEGER NOT NULL,
          currency TEXT NOT NULL DEFAULT 'EUR',
          baseAmount INTEGER NOT NULL DEFAULT 0,
          baseCurrency TEXT NOT NULL DEFAULT 'EUR',
          date INTEGER NOT NULL,
          note TEXT,
          created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
          updated_at INTEGER NOT NULL DEFAULT (strftime('%s','now'))
        );

        CREATE INDEX IF NOT EXISTS idx_transactions_feed
          ON transactions(date DESC, created_at DESC, id DESC);
        CREATE INDEX IF NOT EXISTS idx_transactions_category_feed
          ON transactions(category_id, date DESC, created_at DESC, id DESC);
        CREATE INDEX IF NOT EXISTS idx_transactions_date_account_type_cover
          ON transactions(date, account_id, type, amount, baseAmount, baseCurrency);
        CREATE INDEX IF NOT EXISTS idx_transactions_date_category_ie_cover
          ON transactions(date, category_id, type, baseAmount)
          WHERE type IN ('income','expense');
        CREATE INDEX IF NOT EXISTS idx_transactions_account_date_balance
          ON transactions(account_id, date, type, amount, baseAmount, baseCurrency);

        CREATE TABLE IF NOT EXISTS currency_rates (
          base TEXT NOT NULL,
          quote TEXT NOT NULL,
          rate REAL NOT NULL,
          date INTEGER NOT NULL,
          PRIMARY KEY (base, quote, date)
        );

        CREATE INDEX IF NOT EXISTS idx_currency_rates_base_date_desc_cover
          ON currency_rates(base, date DESC, quote, rate);

        CREATE TABLE IF NOT EXISTS recurring_rules (
          id TEXT PRIMARY KEY NOT NULL,
          account_id TEXT NOT NULL REFERENCES accounts(id),
          category_id TEXT REFERENCES categories(id),
          type TEXT NOT NULL CHECK(type IN ('income','expense')),
          amount INTEGER NOT NULL,
          currency TEXT NOT NULL DEFAULT 'EUR',
          note TEXT,
          frequency TEXT NOT NULL CHECK(frequency IN ('daily','weekly','biweekly','monthly','yearly')),
          start_date INTEGER NOT NULL,
          end_date INTEGER,
          next_due_date INTEGER NOT NULL,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
          updated_at INTEGER NOT NULL DEFAULT (strftime('%s','now'))
        );

        CREATE TABLE IF NOT EXISTS recurring_rule_runs (
          id TEXT PRIMARY KEY NOT NULL,
          rule_id TEXT NOT NULL REFERENCES recurring_rules(id) ON DELETE CASCADE,
          scheduled_for_date INTEGER NOT NULL,
          transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
          created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
          UNIQUE(rule_id, scheduled_for_date)
        );
        CREATE INDEX IF NOT EXISTS idx_recurring_rules_active_due_created
          ON recurring_rules(is_active, next_due_date, created_at);
        CREATE INDEX IF NOT EXISTS idx_recurring_rules_active_type_due
          ON recurring_rules(is_active, type, next_due_date);
        CREATE INDEX IF NOT EXISTS idx_recurring_rules_list_order
          ON recurring_rules(is_active DESC, next_due_date ASC, created_at DESC);

        CREATE INDEX IF NOT EXISTS idx_recurring_rule_runs_rule_date
          ON recurring_rule_runs(rule_id, scheduled_for_date);
      `);

    await seedDefaults(db);
    await db.execAsync(`PRAGMA user_version = 1`);
  }

  if (currentDbVersion < 2) {
    // Clear cached currency rates so newly added currencies are re-fetched.
    await db.runAsync('DELETE FROM currency_rates');
    await db.execAsync(`PRAGMA user_version = 2`);
  }

  if (currentDbVersion < 3) {
    await db.execAsync(`
      ALTER TABLE transactions ADD COLUMN merchant_name TEXT;
      ALTER TABLE transactions ADD COLUMN location TEXT;
    `);
    await db.execAsync(`PRAGMA user_version = 3`);
  }

  if (currentDbVersion < 4) {
    await db.execAsync(`
      ALTER TABLE transactions ADD COLUMN merchant_logo_slug TEXT;
    `);
    await db.execAsync(`PRAGMA user_version = 4`);
  }

  if (currentDbVersion < 5) {
    await db.execAsync(`
      CREATE INDEX IF NOT EXISTS idx_transactions_account_date_balance
        ON transactions(account_id, date, type, amount, baseAmount, baseCurrency);
      CREATE INDEX IF NOT EXISTS idx_recurring_rules_list_order
        ON recurring_rules(is_active DESC, next_due_date ASC, created_at DESC);
    `);
    await db.execAsync(`PRAGMA user_version = 5`);
  }

  if (currentDbVersion < 6) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        ALTER TABLE transactions ADD COLUMN transfer_id TEXT;
        ALTER TABLE transactions ADD COLUMN is_adjustment INTEGER NOT NULL DEFAULT 0;
        CREATE INDEX IF NOT EXISTS idx_transactions_transfer ON transactions(transfer_id) WHERE transfer_id IS NOT NULL;
        ALTER TABLE categories ADD COLUMN kind TEXT NOT NULL DEFAULT 'expense' CHECK(kind IN ('expense','income'));
      `);
      await db.execAsync(BACKFILL_CATEGORY_KIND_SQL);
      await db.execAsync(`UPDATE transactions SET baseAmount = ABS(baseAmount) WHERE type = 'transfer' AND baseAmount < 0`);
      await db.execAsync(`PRAGMA user_version = 6`);
    });
  }

  if (currentDbVersion < 7) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS transaction_tags (
          transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
          tag TEXT NOT NULL COLLATE NOCASE,
          PRIMARY KEY (transaction_id, tag)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS idx_transaction_tags_tag ON transaction_tags(tag, transaction_id);
      `);
      await db.execAsync(`PRAGMA user_version = 7`);
    });
  }

  if (currentDbVersion < 8) {
    await db.withTransactionAsync(async () => {
      const rows = await db.getAllAsync<{ id: string; merchant_name: string | null; note: string | null }>(
        `SELECT id, merchant_name, note FROM transactions WHERE merchant_logo_slug IS NULL AND (merchant_name IS NOT NULL OR note IS NOT NULL)`,
      );
      for (const row of rows) {
        const slug = inferMerchantLogoSlug(row);
        if (slug) await db.runAsync(`UPDATE transactions SET merchant_logo_slug = ? WHERE id = ?`, [slug, row.id]);
      }
      await db.execAsync(`PRAGMA user_version = 8`);
    });
  }
}
