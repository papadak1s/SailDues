import { SQLiteDatabase } from 'expo-sqlite';

// Runs once when the app starts.
// The database has a version number (PRAGMA user_version). Each "migration" below
// upgrades it one step, so phones that already have data keep it.
export async function initDb(db: SQLiteDatabase) {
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

        -- Starting prices: change them from the "Τιμοκατάλογος" screen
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

  // Version 3: exactly ONE administrator account (fixed username and password).
  // Only the password's hash is stored here, never the password itself.
  if (version < 3) {
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO admins (username, password_hash, salt) VALUES (?, ?, ?)
         ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, salt = excluded.salt`,
        ADMIN_USERNAME,
        '9f1fbe33dbbff493422c5ce7dea3442a03859f646f8bdcec2523a78f696dc3ae',
        'a31e98d3-0b76-48c5-9a87-de8e693dce51'
      );
      const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM admins WHERE username = ?', ADMIN_USERNAME);
      const adminId = row!.id;
      // Transactions entered by any test accounts now belong to the one administrator
      await db.runAsync('UPDATE transactions SET created_by = ? WHERE created_by IS NOT NULL', adminId);
      await db.runAsync('DELETE FROM admins WHERE id != ?', adminId);
      await db.execAsync('PRAGMA user_version = 3;');
    });
  }
}

export const ADMIN_USERNAME = 'IstoploikosAdmin';

export type MemberWithBalance = {
  id: number;
  name: string;
  member_no: string | null;
  phone: string | null;
  balance: number; // > 0 owes, < 0 credit
};

// Members with their balance: charges minus payments
export const MEMBERS_WITH_BALANCE_SQL = `
  SELECT m.id, m.name, m.member_no, m.phone,
    COALESCE(SUM(CASE WHEN t.type = 'charge' THEN t.amount ELSE -t.amount END), 0) AS balance
  FROM members m
  LEFT JOIN transactions t ON t.member_id = m.id
  WHERE m.active = 1
  GROUP BY m.id
  ORDER BY m.name
`;

// 12.5 -> "12,50 €"
export function euro(n: number) {
  return n.toFixed(2).replace('.', ',') + ' €';
}

export type Member = {
  id: number;
  name: string;
  member_no: string | null;
  phone: string | null;
  email: string | null;
  active: number;
  created_at: string;
};

export type Transaction = {
  id: number;
  member_id: number;
  type: 'charge' | 'payment';
  amount: number;
  date: string; // stored as YYYY-MM-DD
  description: string | null;
  receipt_no: number | null;
  created_by: number | null; // admin who entered it
  plan_id: string | null; // subscription plan, if it was a plan charge
};

export type Plan = {
  id: string;
  name: string;
  months: number;
  price: number;
  sort: number;
};

const pad = (n: number) => String(n).padStart(2, '0');

// Today's date as "08/12/2026"
export function todayGR() {
  const d = new Date();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

// "08/12/2026" -> "2026-12-08" (null if it's not a real date, e.g. 31/02/2026)
export function grToISO(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
  if (year < 2000 || year > 2100) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

// "2026-12-08" -> "08/12/2026"
export function isoToGR(s: string) {
  const [y, m, d] = s.split('-');
  return `${d}/${m}/${y}`;
}
