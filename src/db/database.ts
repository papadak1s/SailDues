import { SQLiteDatabase } from 'expo-sqlite';

// Runs once when the app starts: creates the tables if they don't exist
export async function initDb(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA foreign_keys = ON;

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
  `);
}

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
};

const pad = (n: number) => String(n).padStart(2, '0');

// Today's date as "08/12/2026"
export function todayGR() {
  const d = new Date();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

// "08/12/2026" -> "2026-12-08" (null if it's not a valid date)
export function grToISO(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${m[3]}-${pad(month)}-${pad(day)}`;
}

// "2026-12-08" -> "08/12/2026"
export function isoToGR(s: string) {
  const [y, m, d] = s.split('-');
  return `${d}/${m}/${y}`;
}