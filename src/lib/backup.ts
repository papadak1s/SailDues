import { SQLiteDatabase } from 'expo-sqlite';
import { Member, Plan, Transaction } from '../db/database';

type AdminRow = { id: number; username: string; password_hash: string; salt: string; created_at: string };

// Everything the app knows, in one JSON file
export type Backup = {
  app: 'saildues';
  version: 1;
  created: string; // ISO date-time
  admins: AdminRow[];
  plans: Plan[];
  members: Member[];
  transactions: Transaction[];
};

export async function buildBackup(db: SQLiteDatabase): Promise<Backup> {
  return {
    app: 'saildues',
    version: 1,
    created: new Date().toISOString(),
    admins: await db.getAllAsync<AdminRow>('SELECT * FROM admins ORDER BY id'),
    plans: await db.getAllAsync<Plan>('SELECT * FROM plans ORDER BY sort'),
    members: await db.getAllAsync<Member>('SELECT * FROM members ORDER BY id'),
    transactions: await db.getAllAsync<Transaction>('SELECT * FROM transactions ORDER BY id'),
  };
}

// Reads a backup file and checks it really is one of ours. Throws a Greek message if not.
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Το αρχείο δεν είναι αντίγραφο ασφαλείας (δεν είναι JSON).');
  }
  const b = data as Partial<Backup>;
  if (
    b?.app !== 'saildues' ||
    !Array.isArray(b.admins) ||
    !Array.isArray(b.plans) ||
    !Array.isArray(b.members) ||
    !Array.isArray(b.transactions)
  ) {
    throw new Error('Το αρχείο δεν είναι αντίγραφο ασφαλείας αυτής της εφαρμογής.');
  }
  if (b.admins.length === 0) {
    throw new Error('Το αντίγραφο δεν έχει λογαριασμό διαχειριστή.');
  }
  for (const t of b.transactions) {
    if ((t.type !== 'charge' && t.type !== 'payment') || !(t.amount > 0)) {
      throw new Error('Το αντίγραφο έχει κινήσεις με λάθος στοιχεία.');
    }
  }
  return b as Backup;
}

// Replaces ALL current data with the backup's data, in one transaction:
// if anything fails, nothing changes.
export async function restoreBackup(db: SQLiteDatabase, b: Backup) {
  await db.withTransactionAsync(async () => {
    // Children first, because of the foreign keys
    await db.runAsync('DELETE FROM transactions');
    await db.runAsync('DELETE FROM members');
    await db.runAsync('DELETE FROM plans');
    await db.runAsync('DELETE FROM admins');

    for (const a of b.admins) {
      await db.runAsync(
        'INSERT INTO admins (id, username, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)',
        a.id, a.username, a.password_hash, a.salt, a.created_at
      );
    }
    for (const p of b.plans) {
      await db.runAsync(
        'INSERT INTO plans (id, name, months, price, sort) VALUES (?, ?, ?, ?, ?)',
        p.id, p.name, p.months, p.price, p.sort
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
           (id, member_id, type, amount, date, description, receipt_no, created_by, plan_id, cancelled, cancel_reason, cancelled_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        t.id, t.member_id, t.type, t.amount, t.date, t.description, t.receipt_no,
        t.created_by, t.plan_id, t.cancelled ?? 0, t.cancel_reason ?? null, t.cancelled_at ?? null
      );
    }
  });
}
