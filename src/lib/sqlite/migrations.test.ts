import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createTestDb } from '@/test-utils/sqlite-db';
import { migrateDb } from './migrations';

async function createV5Db() {
  const db = await createTestDb();
  await db.execAsync(`
    DROP INDEX idx_transactions_transfer;
    ALTER TABLE transactions DROP COLUMN transfer_id;
    ALTER TABLE transactions DROP COLUMN is_adjustment;
    ALTER TABLE categories DROP COLUMN kind;
    PRAGMA user_version = 5;
  `);
  return db;
}

describe('migration 6', () => {
  it('adds transfer, adjustment and kind columns and backfills kind', async () => {
    const db = await createV5Db();
    await db.execAsync(`
      INSERT INTO accounts (id, name, type) VALUES ('acc', 'Checking', 'checking');
      INSERT INTO categories (id, name, color) VALUES
        ('cat_food', 'Food', '#f00'),
        ('cat_refunds', 'Refunds', '#f00'),
        ('cat_job', 'Job', '#0f0'),
        ('cat_salary', 'Salary', '#0f0'),
        ('cat_freelance', 'Freelance', '#0f0'),
        ('cat_rent_in', 'Rent in', '#0f0'),
        ('cat_empty', 'Empty', '#ccc'),
        ('_unknown', 'Unknown', '#333');
      INSERT INTO transactions (id, account_id, category_id, type, amount, baseAmount, date) VALUES
        ('t1', 'acc', 'cat_food', 'expense', 1000, 1000, 1),
        ('t2', 'acc', 'cat_food', 'income', 200, 200, 1),
        ('t3', 'acc', 'cat_refunds', 'income', 500, 500, 1),
        ('t4', 'acc', 'cat_refunds', 'expense', 500, 500, 1),
        ('t5', 'acc', 'cat_job', 'income', 300000, 300000, 1),
        ('t6', 'acc', 'cat_freelance', 'expense', 900, 900, 1),
        ('t7', 'acc', '_unknown', 'income', 9999, 9999, 1),
        ('t8', 'acc', NULL, 'transfer', -700, -700, 1);
      INSERT INTO recurring_rules (id, account_id, category_id, type, amount, frequency, start_date, next_due_date) VALUES
        ('r1', 'acc', 'cat_rent_in', 'income', 80000, 'monthly', 1, 1);
    `);

    await migrateDb(db as any);

    expect(await db.getFirstAsync('PRAGMA user_version')).toEqual({ user_version: 8 });
    expect(await db.getAllAsync('SELECT id, kind FROM categories ORDER BY id')).toEqual([
      { id: '_unknown', kind: 'expense' },
      { id: 'cat_empty', kind: 'expense' },
      { id: 'cat_food', kind: 'expense' },
      { id: 'cat_freelance', kind: 'expense' },
      { id: 'cat_job', kind: 'income' },
      { id: 'cat_refunds', kind: 'expense' },
      { id: 'cat_rent_in', kind: 'income' },
      { id: 'cat_salary', kind: 'income' },
    ]);
    expect(await db.getFirstAsync('SELECT transfer_id, is_adjustment FROM transactions WHERE id = ?', ['t1']))
      .toEqual({ transfer_id: null, is_adjustment: 0 });
    expect(await db.getFirstAsync('SELECT amount, baseAmount FROM transactions WHERE id = ?', ['t8']))
      .toEqual({ amount: -700, baseAmount: 700 });
    expect(await db.getFirstAsync(`SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_transactions_transfer'`))
      .toEqual({ name: 'idx_transactions_transfer' });
  });

  it('rejects an unknown category kind', async () => {
    const db = await createTestDb();
    await expect(db.runAsync(`INSERT INTO categories (id, name, color, kind) VALUES ('c', 'C', '#000', 'transfer')`))
      // better-sqlite3 errors come from another realm under --runInBand, so toThrow's instanceof check fails
      .rejects
      .toHaveProperty('message', expect.stringMatching(/CHECK constraint failed/));
  });
});

describe('migration 7', () => {
  it('creates transaction_tags on a fresh database', async () => {
    const db = await createTestDb();

    expect(await db.getFirstAsync('PRAGMA user_version')).toEqual({ user_version: 8 });
    expect(await db.getFirstAsync(`SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_transaction_tags_tag'`))
      .toEqual({ name: 'idx_transaction_tags_tag' });
  });

  it('upgrades a populated v6 database without touching its rows', async () => {
    const db = await createTestDb();
    await db.execAsync(`
      DROP TABLE transaction_tags;
      PRAGMA user_version = 6;
      INSERT INTO accounts (id, name, type) VALUES ('acc', 'Checking', 'checking');
      INSERT INTO transactions (id, account_id, type, amount, baseAmount, date) VALUES ('t1', 'acc', 'expense', 1234, 1234, 1);
    `);

    await migrateDb(db as any);

    expect(await db.getFirstAsync('PRAGMA user_version')).toEqual({ user_version: 8 });
    expect(await db.getAllAsync('SELECT id, amount, baseAmount FROM transactions')).toEqual([{ id: 't1', amount: 1234, baseAmount: 1234 }]);
    expect(await db.getAllAsync('SELECT * FROM transaction_tags')).toEqual([]);
  });

  it('is a no-op when run again', async () => {
    const db = await createTestDb();
    await db.execAsync(`
      INSERT INTO accounts (id, name, type) VALUES ('acc', 'Checking', 'checking');
      INSERT INTO transactions (id, account_id, type, amount, baseAmount, date) VALUES ('t1', 'acc', 'expense', 1, 1, 1);
      INSERT INTO transaction_tags (transaction_id, tag) VALUES ('t1', 'Lisbon');
    `);

    await migrateDb(db as any);

    expect(await db.getFirstAsync('PRAGMA user_version')).toEqual({ user_version: 8 });
    expect(await db.getAllAsync('SELECT transaction_id, tag FROM transaction_tags')).toEqual([{ transaction_id: 't1', tag: 'Lisbon' }]);
    expect(await db.getAllAsync('SELECT id FROM categories')).toEqual([]);
  });

  it('enforces foreign keys so tags go with their transaction', async () => {
    const db = await createTestDb();
    await db.execAsync(`
      INSERT INTO accounts (id, name, type) VALUES ('acc', 'Checking', 'checking');
      INSERT INTO transactions (id, account_id, type, amount, baseAmount, date) VALUES ('t1', 'acc', 'expense', 1, 1, 1), ('t2', 'acc', 'expense', 1, 1, 1);
      INSERT INTO transaction_tags (transaction_id, tag) VALUES ('t1', 'Lisbon'), ('t2', 'Lisbon');
    `);

    expect(await db.getFirstAsync('PRAGMA foreign_keys')).toEqual({ foreign_keys: 1 });
    await db.runAsync(`DELETE FROM transactions WHERE id = 't1'`);
    expect(await db.getAllAsync('SELECT transaction_id FROM transaction_tags')).toEqual([{ transaction_id: 't2' }]);
    await expect(db.runAsync(`INSERT INTO transaction_tags (transaction_id, tag) VALUES ('missing', 'x')`))
      .rejects
      .toHaveProperty('message', expect.stringMatching(/FOREIGN KEY constraint failed/));
  });
});

// Shipped blocks have already run on devices. Add a new block instead of editing one;
// once a new block ships, append its hash here.
const SHIPPED_BLOCK_HASHES: Record<number, string> = {
  1: 'ec8c14588920455d',
  2: 'acc2b7860708bb96',
  3: '879a1f43e76595ac',
  4: '2969b8d3e217866d',
  5: '2311cb47fc94b059',
  6: '86bf429857188fc1',
  7: '4a5bf4a01da701c7',
};

describe('migration blocks are forward-only', () => {
  const source = readFileSync(join(__dirname, 'migrations.ts'), 'utf8');
  const parts = source.split(/^ {2}if \(currentDbVersion < (\d+)\) \{$/m);
  const blocks = Array.from({ length: (parts.length - 1) / 2 }, (_, i) => ({
    version: Number(parts[2 * i + 1]),
    body: parts[2 * i + 2]!.split(/^ {2}\}$/m)[0]!,
  }));

  it('numbers blocks 1..N in order and ends at user_version N', async () => {
    expect(blocks.map((b) => b.version)).toEqual(blocks.map((_, i) => i + 1));
    const db = await createTestDb();
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(row?.user_version).toBe(blocks.length);
  });

  it('leaves shipped blocks byte-for-byte unchanged', () => {
    for (const [version, hash] of Object.entries(SHIPPED_BLOCK_HASHES)) {
      const block = blocks.find((b) => b.version === Number(version));
      const actual = block && createHash('sha256').update(block.body).digest('hex').slice(0, 16);
      if (actual !== hash)
        throw new Error(`Migration block ${version} changed. It has already run on devices: revert it and append a new migration block instead.`);
    }
  });
});

describe('migration 8', () => {
  it('fills empty logo slugs and keeps existing ones', async () => {
    const db = await createTestDb();
    await db.execAsync(`
      PRAGMA user_version = 7;
      INSERT INTO accounts (id, name, type) VALUES ('acc', 'Checking', 'checking');
      INSERT INTO transactions (id, account_id, type, amount, baseAmount, date, merchant_name, note, merchant_logo_slug) VALUES
        ('t1', 'acc', 'expense', 1, 1, 1, 'Google', NULL, NULL),
        ('t2', 'acc', 'expense', 1, 1, 1, NULL, 'netflix', NULL),
        ('t3', 'acc', 'expense', 1, 1, 1, 'Corner shop', NULL, NULL),
        ('t4', 'acc', 'expense', 1, 1, 1, 'Google', NULL, 'custom');
    `);

    await migrateDb(db as any);

    expect(await db.getFirstAsync('PRAGMA user_version')).toEqual({ user_version: 8 });
    expect(await db.getAllAsync('SELECT id, merchant_logo_slug FROM transactions ORDER BY id')).toEqual([
      { id: 't1', merchant_logo_slug: 'google' },
      { id: 't2', merchant_logo_slug: 'netflix' },
      { id: 't3', merchant_logo_slug: null },
      { id: 't4', merchant_logo_slug: 'custom' },
    ]);
  });
});
