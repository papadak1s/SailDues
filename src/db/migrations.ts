// Creates and upgrades the database.
// The database has a version number (PRAGMA user_version). Each migration below upgrades it one
// step, so phones that already have data keep it. Never change an old migration: add a new one.
import type { Db } from './queries';

// The one administrator account created on first start. The default password is public on purpose
// (see README) so testers can try the app; the club should change it before real use.
export const DEFAULT_ADMIN_USERNAME = 'IstoploikosAdmin';
// Legacy format: SHA-256 of "salt:password". Upgraded to PBKDF2 automatically at the first login.
export const DEFAULT_PASSWORD_HASH = '9f1fbe33dbbff493422c5ce7dea3442a03859f646f8bdcec2523a78f696dc3ae';
const DEFAULT_PASSWORD_SALT = 'a31e98d3-0b76-48c5-9a87-de8e693dce51';

export const SCHEMA_VERSION = 5;

export async function initDb(db: Db) {
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;

  // Version 1: members and transactions
  if (version < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS members (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          member_no TEXT,
          phone TEXT,
          email TEXT,
          active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (date('now'))
        );

        CREATE TABLE IF NOT EXISTS transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
          type TEXT NOT NULL CHECK (type IN ('charge', 'payment')),
          amount REAL NOT NULL CHECK (amount > 0),
          date TEXT NOT NULL,
          description TEXT,
          receipt_no INTEGER
        );

        PRAGMA user_version = 1;
      `);
    });
  }

  // Version 2: administrators, subscription plans, and who made each transaction
  if (version < 2) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS admins (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL UNIQUE COLLATE NOCASE,
          password_hash TEXT NOT NULL,
          salt TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (date('now'))
        );

        CREATE TABLE IF NOT EXISTS plans (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          months INTEGER NOT NULL,
          price REAL NOT NULL CHECK (price > 0),
          sort INTEGER NOT NULL
        );

        INSERT OR IGNORE INTO plans (id, name, months, price, sort) VALUES
          ('month1', 'Μηνιαία συνδρομή', 1, 20, 1),
          ('month3', 'Τρίμηνη συνδρομή', 3, 55, 2),
          ('year1', 'Ετήσια συνδρομή', 12, 200, 3);

        ALTER TABLE transactions ADD COLUMN created_by INTEGER REFERENCES admins(id);
        ALTER TABLE transactions ADD COLUMN plan_id TEXT REFERENCES plans(id);

        PRAGMA user_version = 2;
      `);
    });
  }

  // Version 3: exactly ONE administrator account
  if (version < 3) {
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO admins (username, password_hash, salt) VALUES (?, ?, ?)
         ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, salt = excluded.salt`,
        DEFAULT_ADMIN_USERNAME,
        DEFAULT_PASSWORD_HASH,
        DEFAULT_PASSWORD_SALT
      );
      const admin = await db.getFirstAsync<{ id: number }>('SELECT id FROM admins WHERE username = ?', DEFAULT_ADMIN_USERNAME);
      if (!admin) throw new Error('Admin account was not created');
      await db.runAsync('UPDATE transactions SET created_by = ? WHERE created_by IS NOT NULL', admin.id);
      await db.runAsync('DELETE FROM admins WHERE id != ?', admin.id);
      await db.execAsync('PRAGMA user_version = 3;');
    });
  }

  // Version 4: transactions can be cancelled instead of deleted
  if (version < 4) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        ALTER TABLE transactions ADD COLUMN cancelled INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE transactions ADD COLUMN cancel_reason TEXT;
        ALTER TABLE transactions ADD COLUMN cancelled_at TEXT;
        PRAGMA user_version = 4;
      `);
    });
  }

  // Version 5:
  // - money in cents (whole numbers), so balances are exact (0,10 + 0,20 - 0,30 = 0, not 0,0000000001)
  // - bulk charges remember their batch, so a whole batch can be cancelled at once
  // - a flag for the public demo password, settings table (club details etc.)
  // - indexes: faster balances, and two payments can never get the same receipt number
  if (version < 5) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        ALTER TABLE transactions RENAME COLUMN amount TO amount_cents;
        UPDATE transactions SET amount_cents = CAST(ROUND(amount_cents * 100) AS INTEGER);
        ALTER TABLE plans RENAME COLUMN price TO price_cents;
        UPDATE plans SET price_cents = CAST(ROUND(price_cents * 100) AS INTEGER);

        ALTER TABLE transactions ADD COLUMN batch_id TEXT;
        ALTER TABLE admins ADD COLUMN default_password INTEGER NOT NULL DEFAULT 0;

        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_transactions_member ON transactions(member_id, date);
        CREATE INDEX IF NOT EXISTS idx_transactions_batch ON transactions(batch_id);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_receipt ON transactions(receipt_no);
      `);
      await db.runAsync('UPDATE admins SET default_password = (password_hash = ?)', DEFAULT_PASSWORD_HASH);
      await db.execAsync('PRAGMA user_version = 5;');
    });
  }
}
