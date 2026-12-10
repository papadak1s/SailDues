import type { Db } from '@/db/queries';
import { SETTING, setSetting } from '@/db/queries';
import type { Admin, Member, Plan, SettingRow, Transaction } from '@/db/types';

// Everything the app knows, in one JSON file.
// Version 2 stores money in cents. Version 1 files (amounts in euros) can still be restored.
export const BACKUP_VERSION = 2;

export type Backup = {
  app: 'saildues';
  version: number;
  created: string; // ISO date-time
  admins: Admin[];
  plans: Plan[];
  members: Member[];
  transactions: Transaction[];
  settings: SettingRow[];
};

// Settings that belong to this device only and are never copied
const LOCAL_SETTINGS: string[] = [SETTING.lastBackupAt, SETTING.loginFailed, SETTING.loginLockedUntil];

export async function buildBackup(db: Db): Promise<Backup> {
  const settings = await db.getAllAsync<SettingRow>('SELECT key, value FROM settings ORDER BY key');
  return {
    app: 'saildues',
    version: BACKUP_VERSION,
    created: new Date().toISOString(),
    admins: await db.getAllAsync<Admin>('SELECT * FROM admins ORDER BY id'),
    plans: await db.getAllAsync<Plan>('SELECT * FROM plans ORDER BY sort'),
    members: await db.getAllAsync<Member>('SELECT * FROM members ORDER BY id'),
    transactions: await db.getAllAsync<Transaction>('SELECT * FROM transactions ORDER BY id'),
    settings: settings.filter((s) => !LOCAL_SETTINGS.includes(s.key)),
  };
}

export async function markBackupDone(db: Db) {
  await setSetting(db, SETTING.lastBackupAt, new Date().toISOString());
}

// ---------- Checking a backup file ----------

class BackupError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown): v is number => Number.isInteger(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isOptStr = (v: unknown) => v === null || v === undefined || typeof v === 'string';
const isOptInt = (v: unknown) => v === null || v === undefined || Number.isInteger(v);
// Exactly YYYY-MM-DD (nothing after it), so a date can never carry other text into a receipt
const isIsoDate = (v: unknown): v is string => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isFlag = (v: unknown) => v === 0 || v === 1;

function fail(what: string, index: number): never {
  throw new BackupError(`Το αντίγραφο έχει λάθος στοιχεία (${what}, εγγραφή ${index + 1}).`);
}

// Euros (version 1) or cents (version 2) -> cents
function toCents(v: unknown, version: number): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  const cents = version === 1 ? Math.round(v * 100) : v;
  return Number.isInteger(cents) && cents > 0 ? cents : null;
}

// Reads a backup file and checks every record. Throws an Error with a Greek message if anything is wrong,
// so a broken file is rejected before the current data is touched.
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Το αρχείο δεν είναι αντίγραφο ασφαλείας (δεν είναι JSON).');
  }
  if (
    !isObj(data) ||
    data.app !== 'saildues' ||
    !Array.isArray(data.admins) ||
    !Array.isArray(data.plans) ||
    !Array.isArray(data.members) ||
    !Array.isArray(data.transactions)
  ) {
    throw new Error('Το αρχείο δεν είναι αντίγραφο ασφαλείας αυτής της εφαρμογής.');
  }
  const version = data.version;
  if (version !== 1 && version !== 2) {
    throw new Error('Το αντίγραφο είναι από νεότερη έκδοση της εφαρμογής. Ενημέρωσε την εφαρμογή και δοκίμασε ξανά.');
  }
  if (data.admins.length !== 1) {
    throw new Error('Το αντίγραφο πρέπει να έχει ακριβώς έναν λογαριασμό διαχειριστή.');
  }

  const admins: Admin[] = data.admins.map((a, i) => {
    if (!isObj(a) || !isInt(a.id) || !isStr(a.username) || !isStr(a.password_hash) || !isStr(a.salt)) fail('διαχειριστής', i);
    return {
      id: a.id,
      username: a.username,
      password_hash: a.password_hash,
      salt: a.salt,
      default_password: a.default_password === 1 ? 1 : 0,
      created_at: isIsoDate(a.created_at) ? a.created_at : new Date().toISOString().slice(0, 10),
    };
  });

  const plans: Plan[] = data.plans.map((p, i) => {
    const price = isObj(p) ? toCents(version === 1 ? p.price : p.price_cents, version) : null;
    if (!isObj(p) || !isStr(p.id) || !isStr(p.name) || !isInt(p.months) || !isInt(p.sort) || price === null) fail('πακέτο', i);
    return { id: p.id, name: p.name, months: p.months, price_cents: price, sort: p.sort };
  });

  const memberIds = new Set<number>();
  const members: Member[] = data.members.map((m, i) => {
    if (
      !isObj(m) || !isInt(m.id) || !isStr(m.name) || !m.name.trim() ||
      !isOptStr(m.member_no) || !isOptStr(m.phone) || !isOptStr(m.email) || !isFlag(m.active)
    ) fail('μέλος', i);
    if (memberIds.has(m.id)) fail('μέλος', i);
    memberIds.add(m.id);
    return {
      id: m.id,
      name: m.name,
      member_no: (m.member_no as string | null) ?? null,
      phone: (m.phone as string | null) ?? null,
      email: (m.email as string | null) ?? null,
      active: m.active as number,
      created_at: isIsoDate(m.created_at) ? m.created_at : new Date().toISOString().slice(0, 10),
    };
  });

  const planIds = new Set(plans.map((p) => p.id));
  const adminIds = new Set(admins.map((a) => a.id));
  const receiptNos = new Set<number>();
  const transactions: Transaction[] = data.transactions.map((t, i) => {
    const amount = isObj(t) ? toCents(version === 1 ? t.amount : t.amount_cents, version) : null;
    if (
      !isObj(t) || !isInt(t.id) || !isInt(t.member_id) || !memberIds.has(t.member_id) ||
      (t.type !== 'charge' && t.type !== 'payment') || amount === null || !isIsoDate(t.date) ||
      !isOptStr(t.description) || !isOptInt(t.receipt_no) || !isOptStr(t.plan_id) || !isOptInt(t.created_by)
    ) fail('κίνηση', i);
    if (t.plan_id && !planIds.has(t.plan_id as string)) fail('κίνηση', i);
    if (isInt(t.receipt_no)) {
      if (receiptNos.has(t.receipt_no)) fail('διπλός αριθμός απόδειξης', i);
      receiptNos.add(t.receipt_no);
    }
    return {
      id: t.id,
      member_id: t.member_id,
      type: t.type,
      amount_cents: amount,
      date: t.date as string,
      description: (t.description as string | null) ?? null,
      receipt_no: (t.receipt_no as number | null) ?? null,
      created_by: isInt(t.created_by) && adminIds.has(t.created_by) ? t.created_by : null,
      plan_id: (t.plan_id as string | null) ?? null,
      batch_id: isStr(t.batch_id) ? t.batch_id : null,
      cancelled: t.cancelled === 1 ? 1 : 0,
      cancel_reason: isStr(t.cancel_reason) ? t.cancel_reason : null,
      cancelled_at: isIsoDate(t.cancelled_at) ? t.cancelled_at : null,
    };
  });

  const settings: SettingRow[] = Array.isArray(data.settings)
    ? data.settings.filter(
        (s): s is SettingRow => isObj(s) && isStr(s.key) && isStr(s.value) && !LOCAL_SETTINGS.includes(s.key)
      )
    : [];

  return {
    app: 'saildues',
    version: BACKUP_VERSION,
    created: isStr(data.created) ? data.created : '',
    admins,
    plans,
    members,
    transactions,
    settings,
  };
}

// Replaces ALL current data with the backup's data, in one transaction:
// if anything fails, nothing changes.
export async function restoreBackup(db: Db, b: Backup) {
  await db.withTransactionAsync(async () => {
    // Children first, because of the foreign keys
    await db.runAsync('DELETE FROM transactions');
    await db.runAsync('DELETE FROM members');
    await db.runAsync('DELETE FROM plans');
    await db.runAsync('DELETE FROM admins');
    await db.runAsync(`DELETE FROM settings WHERE key NOT IN (${LOCAL_SETTINGS.map(() => '?').join(', ')})`, ...LOCAL_SETTINGS);

    for (const a of b.admins) {
      await db.runAsync(
        'INSERT INTO admins (id, username, password_hash, salt, default_password, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        a.id, a.username, a.password_hash, a.salt, a.default_password, a.created_at
      );
    }
    for (const p of b.plans) {
      await db.runAsync(
        'INSERT INTO plans (id, name, months, price_cents, sort) VALUES (?, ?, ?, ?, ?)',
        p.id, p.name, p.months, p.price_cents, p.sort
      );
    }
    for (const m of b.members) {
      await db.runAsync(
        'INSERT INTO members (id, name, member_no, phone, email, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        m.id, m.name, m.member_no, m.phone, m.email, m.active, m.created_at
      );
    }
    for (const t of b.transactions) {
      await db.runAsync(
        `INSERT INTO transactions
           (id, member_id, type, amount_cents, date, description, receipt_no, created_by, plan_id, batch_id,
            cancelled, cancel_reason, cancelled_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        t.id, t.member_id, t.type, t.amount_cents, t.date, t.description, t.receipt_no,
        t.created_by, t.plan_id, t.batch_id, t.cancelled, t.cancel_reason, t.cancelled_at
      );
    }
    for (const s of b.settings) {
      await setSetting(db, s.key, s.value);
    }
  });
}
