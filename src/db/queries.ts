// Every database query of the app lives here, so screens never write SQL themselves.
// Money is in cents everywhere.
import type { SQLiteDatabase } from 'expo-sqlite';
import { DEFAULT_CLUB, type Club } from '@/config/club';
import { compareNames } from '@/lib/format';
import type { Admin, Member, MemberWithBalance, Plan, Transaction, TransactionType } from './types';

// The part of the database object we use. Tests pass a Node SQLite database with the same methods.
export type Db = Pick<SQLiteDatabase, 'execAsync' | 'getFirstAsync' | 'getAllAsync' | 'runAsync' | 'withTransactionAsync'>;

// The amount a transaction adds to the balance: + for charges, − for payments, 0 if cancelled.
// `t` is the alias of the transactions table in the query.
export function signedAmountSql(t = 't') {
  return `CASE WHEN ${t}.cancelled = 1 THEN 0 WHEN ${t}.type = 'charge' THEN ${t}.amount_cents ELSE -${t}.amount_cents END`;
}

// ---------- Members ----------

// All members (active and deactivated) with their balance, sorted by name the Greek way
export async function listMembersWithBalance(db: Db): Promise<MemberWithBalance[]> {
  const rows = await db.getAllAsync<MemberWithBalance>(
    `SELECT m.id, m.name, m.member_no, m.phone, m.email, m.active,
            COALESCE(SUM(${signedAmountSql('t')}), 0) AS balance_cents
       FROM members m
       LEFT JOIN transactions t ON t.member_id = m.id
      GROUP BY m.id`
  );
  return rows.sort((a, b) => compareNames(a.name, b.name));
}

export function getMember(db: Db, id: number) {
  return db.getFirstAsync<Member>('SELECT * FROM members WHERE id = ?', id);
}

export async function getMemberBalance(db: Db, memberId: number): Promise<number> {
  const row = await db.getFirstAsync<{ balance: number }>(
    `SELECT COALESCE(SUM(${signedAmountSql('t')}), 0) AS balance FROM transactions t WHERE t.member_id = ?`,
    memberId
  );
  return row?.balance ?? 0;
}

export type MemberInput = { name: string; memberNo: string; phone: string; email: string };

export async function memberNoTaken(db: Db, memberNo: string, exceptId?: number): Promise<boolean> {
  const row = await db.getFirstAsync('SELECT id FROM members WHERE member_no = ? AND id != ?', memberNo, exceptId ?? -1);
  return row !== null;
}

export async function insertMember(db: Db, m: MemberInput): Promise<number> {
  const r = await db.runAsync(
    'INSERT INTO members (name, member_no, phone, email) VALUES (?, ?, ?, ?)',
    m.name,
    m.memberNo || null,
    m.phone || null,
    m.email || null
  );
  return r.lastInsertRowId;
}

export async function updateMember(db: Db, id: number, m: MemberInput) {
  await db.runAsync(
    'UPDATE members SET name = ?, member_no = ?, phone = ?, email = ? WHERE id = ?',
    m.name,
    m.memberNo || null,
    m.phone || null,
    m.email || null,
    id
  );
}

export async function setMemberActive(db: Db, id: number, active: boolean) {
  await db.runAsync('UPDATE members SET active = ? WHERE id = ?', active ? 1 : 0, id);
}

export async function countActiveMembers(db: Db): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM members WHERE active = 1');
  return row?.n ?? 0;
}

// ---------- Transactions ----------

export type TransactionRow = Transaction & { created_by_name: string | null };

export function listMemberTransactions(db: Db, memberId: number) {
  return db.getAllAsync<TransactionRow>(
    `SELECT t.*, a.username AS created_by_name
       FROM transactions t
       LEFT JOIN admins a ON a.id = t.created_by
      WHERE t.member_id = ?
      ORDER BY t.date DESC, t.id DESC`,
    memberId
  );
}

export type TransactionDetails = TransactionRow & {
  member_name: string;
  plan_name: string | null;
  batch_size: number; // how many charges the bulk charge had (0 if not a bulk charge)
  batch_active: number; // how many of them are not cancelled
};

export function getTransactionDetails(db: Db, id: number) {
  return db.getFirstAsync<TransactionDetails>(
    `SELECT t.*, m.name AS member_name, a.username AS created_by_name, p.name AS plan_name,
            (SELECT COUNT(*) FROM transactions b WHERE b.batch_id = t.batch_id) AS batch_size,
            (SELECT COUNT(*) FROM transactions b WHERE b.batch_id = t.batch_id AND b.cancelled = 0) AS batch_active
       FROM transactions t
       JOIN members m ON m.id = t.member_id
       LEFT JOIN admins a ON a.id = t.created_by
       LEFT JOIN plans p ON p.id = t.plan_id
      WHERE t.id = ?`,
    id
  );
}

export type NewTransaction = {
  memberId: number;
  type: TransactionType;
  amountCents: number;
  date: string; // YYYY-MM-DD
  description: string | null;
  createdBy: number | null;
  planId: string | null;
};

// Saves a charge or payment. Payments get the next receipt number; both steps run in one
// transaction and receipt_no has a UNIQUE index, so two payments can never share a number.
export async function addTransaction(db: Db, t: NewTransaction): Promise<{ id: number; receiptNo: number | null }> {
  let result = { id: 0, receiptNo: null as number | null };
  await db.withTransactionAsync(async () => {
    let receiptNo: number | null = null;
    if (t.type === 'payment') {
      const row = await db.getFirstAsync<{ next: number }>('SELECT COALESCE(MAX(receipt_no), 0) + 1 AS next FROM transactions');
      receiptNo = row?.next ?? 1;
    }
    const r = await db.runAsync(
      `INSERT INTO transactions (member_id, type, amount_cents, date, description, receipt_no, created_by, plan_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      t.memberId,
      t.type,
      t.amountCents,
      t.date,
      t.description,
      receiptNo,
      t.createdBy,
      t.planId
    );
    result = { id: r.lastInsertRowId, receiptNo };
  });
  return result;
}

// Cancel = keep the transaction (and its receipt number) but stop counting it in the balance
export async function cancelTransaction(db: Db, id: number, reason: string, dateIso: string) {
  await db.runAsync(
    'UPDATE transactions SET cancelled = 1, cancel_reason = ?, cancelled_at = ? WHERE id = ? AND cancelled = 0',
    reason,
    dateIso,
    id
  );
}

// Cancels every still-active charge of a bulk charge. Returns how many were cancelled.
export async function cancelBatch(db: Db, batchId: string, reason: string, dateIso: string): Promise<number> {
  const r = await db.runAsync(
    'UPDATE transactions SET cancelled = 1, cancel_reason = ?, cancelled_at = ? WHERE batch_id = ? AND cancelled = 0',
    reason,
    dateIso,
    batchId
  );
  return r.changes;
}

export type BulkCharge = {
  batchId: string;
  amountCents: number;
  date: string;
  description: string;
  createdBy: number | null;
  planId: string | null;
};

// One charge for every active member, in one statement. Returns how many members were charged.
export async function bulkCharge(db: Db, b: BulkCharge): Promise<number> {
  const r = await db.runAsync(
    `INSERT INTO transactions (member_id, type, amount_cents, date, description, created_by, plan_id, batch_id)
     SELECT id, 'charge', ?, ?, ?, ?, ?, ? FROM members WHERE active = 1`,
    b.amountCents,
    b.date,
    b.description,
    b.createdBy,
    b.planId,
    b.batchId
  );
  return r.changes;
}

// An earlier, not cancelled bulk charge with the same description (to warn about charging twice)
export function findBulkWithDescription(db: Db, description: string) {
  return db.getFirstAsync<{ date: string; n: number }>(
    `SELECT date, COUNT(*) AS n FROM transactions
      WHERE batch_id IS NOT NULL AND cancelled = 0 AND description = ?
      GROUP BY batch_id ORDER BY date DESC LIMIT 1`,
    description
  );
}

// ---------- Receipts ----------

export type ReceiptRow = {
  type: TransactionType;
  receiptNo: number | null;
  date: string;
  amountCents: number;
  description: string | null;
  memberName: string;
  memberNo: string | null;
  cancelled: number;
  balanceAfterCents: number; // member's balance right after this payment
};

export function getReceipt(db: Db, transactionId: number) {
  return db.getFirstAsync<ReceiptRow>(
    `SELECT t.type AS type, t.receipt_no AS receiptNo, t.date AS date, t.amount_cents AS amountCents,
            t.description AS description, m.name AS memberName, m.member_no AS memberNo,
            t.cancelled AS cancelled,
            (SELECT COALESCE(SUM(${signedAmountSql('x')}), 0)
               FROM transactions x
              WHERE x.member_id = t.member_id
                AND (x.date < t.date OR (x.date = t.date AND x.id <= t.id))) AS balanceAfterCents
       FROM transactions t
       JOIN members m ON m.id = t.member_id
      WHERE t.id = ?`,
    transactionId
  );
}

// ---------- Plans ----------

export function listPlans(db: Db) {
  return db.getAllAsync<Plan>('SELECT * FROM plans ORDER BY sort');
}

export async function updatePlanPrices(db: Db, prices: Record<string, number>) {
  await db.withTransactionAsync(async () => {
    for (const [id, cents] of Object.entries(prices)) {
      await db.runAsync('UPDATE plans SET price_cents = ? WHERE id = ?', cents, id);
    }
  });
}

// ---------- Exports (Excel) ----------

export type TransactionExportRow = {
  date: string;
  member_name: string;
  member_no: string | null;
  type: TransactionType;
  amount_cents: number;
  description: string | null;
  receipt_no: number | null;
  cancelled: number;
  created_by_name: string | null;
};

export function listTransactionsForExport(db: Db) {
  return db.getAllAsync<TransactionExportRow>(
    `SELECT t.date, m.name AS member_name, m.member_no, t.type, t.amount_cents, t.description,
            t.receipt_no, t.cancelled, a.username AS created_by_name
       FROM transactions t
       JOIN members m ON m.id = t.member_id
       LEFT JOIN admins a ON a.id = t.created_by
      ORDER BY t.date, t.id`
  );
}

// ---------- Admin account ----------

export function getAdminByUsername(db: Db, username: string) {
  return db.getFirstAsync<Admin>('SELECT * FROM admins WHERE username = ?', username);
}

export function getAdminById(db: Db, id: number) {
  return db.getFirstAsync<Admin>('SELECT * FROM admins WHERE id = ?', id);
}

export async function setAdminPassword(db: Db, id: number, hash: string, salt: string, isDefault: boolean) {
  await db.runAsync(
    'UPDATE admins SET password_hash = ?, salt = ?, default_password = ? WHERE id = ?',
    hash,
    salt,
    isDefault ? 1 : 0,
    id
  );
}

export async function setAdminUsername(db: Db, id: number, username: string) {
  await db.runAsync('UPDATE admins SET username = ? WHERE id = ?', username, id);
}

// ---------- Settings (club details, last backup, login lockout) ----------

export const SETTING = {
  lastBackupAt: 'last_backup_at',
  loginFailed: 'login_failed',
  loginLockedUntil: 'login_locked_until',
} as const;

const CLUB_KEYS: Record<keyof Club, string> = {
  name: 'club_name',
  address: 'club_address',
  afm: 'club_afm',
  doy: 'club_doy',
  phone: 'club_phone',
  email: 'club_email',
};

export async function getSetting(db: Db, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(db: Db, key: string, value: string) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value
  );
}

// Club details from the database, with the demo values for anything not set yet
export async function getClub(db: Db): Promise<Club> {
  const rows = await db.getAllAsync<{ key: string; value: string }>("SELECT key, value FROM settings WHERE key LIKE 'club_%'");
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const club = { ...DEFAULT_CLUB };
  for (const k of Object.keys(CLUB_KEYS) as (keyof Club)[]) {
    const v = map.get(CLUB_KEYS[k]);
    if (v !== undefined) club[k] = v;
  }
  return club;
}

export async function saveClub(db: Db, club: Club) {
  await db.withTransactionAsync(async () => {
    for (const k of Object.keys(CLUB_KEYS) as (keyof Club)[]) {
      await setSetting(db, CLUB_KEYS[k], club[k]);
    }
  });
}
