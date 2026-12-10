import { beforeEach, describe, expect, it } from '@jest/globals';
import { buildBackup, parseBackup, restoreBackup } from '@/lib/backup';
import { DEFAULT_ADMIN_USERNAME, DEFAULT_PASSWORD_HASH, initDb, SCHEMA_VERSION } from '@/db/migrations';
import * as q from '@/db/queries';
import { openTestDb } from './testDb';

let db: ReturnType<typeof openTestDb>;

beforeEach(async () => {
  db = openTestDb();
  await initDb(db);
});

const member = (name: string, memberNo = '') => q.insertMember(db, { name, memberNo, phone: '', email: '' });

function tx(memberId: number, type: 'charge' | 'payment', amountCents: number, date = '2026-01-10') {
  return q.addTransaction(db, { memberId, type, amountCents, date, description: null, createdBy: null, planId: null });
}

describe('migrations', () => {
  it('creates the latest schema with the demo admin and plans', async () => {
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(v?.user_version).toBe(SCHEMA_VERSION);
    const admin = await q.getAdminByUsername(db, DEFAULT_ADMIN_USERNAME);
    expect(admin?.default_password).toBe(1);
    expect((await q.listPlans(db)).map((p) => p.price_cents)).toEqual([2000, 5500, 20000]);
  });

  it('is safe to run again', async () => {
    await initDb(db);
    expect((await q.listPlans(db)).length).toBe(3);
  });

  it('converts euro amounts of an older database to cents', async () => {
    const old = openTestDb();
    // A version 4 database, as phones had it before the cents change
    old.raw.exec(`
      CREATE TABLE members (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, member_no TEXT, phone TEXT,
        email TEXT, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT (date('now')));
      CREATE TABLE admins (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL, salt TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (date('now')));
      CREATE TABLE plans (id TEXT PRIMARY KEY, name TEXT NOT NULL, months INTEGER NOT NULL,
        price REAL NOT NULL CHECK (price > 0), sort INTEGER NOT NULL);
      CREATE TABLE transactions (id INTEGER PRIMARY KEY AUTOINCREMENT,
        member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
        type TEXT NOT NULL CHECK (type IN ('charge', 'payment')), amount REAL NOT NULL CHECK (amount > 0),
        date TEXT NOT NULL, description TEXT, receipt_no INTEGER, created_by INTEGER REFERENCES admins(id),
        plan_id TEXT REFERENCES plans(id), cancelled INTEGER NOT NULL DEFAULT 0, cancel_reason TEXT, cancelled_at TEXT);
      INSERT INTO admins (username, password_hash, salt) VALUES ('${DEFAULT_ADMIN_USERNAME}', '${DEFAULT_PASSWORD_HASH}', 's');
      INSERT INTO plans VALUES ('year1', 'Ετήσια', 12, 199.99, 1);
      INSERT INTO members (name) VALUES ('Άννα');
      INSERT INTO transactions (member_id, type, amount, date) VALUES (1, 'charge', 10.1, '2026-01-01');
      INSERT INTO transactions (member_id, type, amount, date) VALUES (1, 'charge', 20.2, '2026-01-01');
      INSERT INTO transactions (member_id, type, amount, date, receipt_no) VALUES (1, 'payment', 30.3, '2026-01-02', 1);
      PRAGMA user_version = 4;
    `);
    await initDb(old);
    expect((await q.listPlans(old))[0].price_cents).toBe(19999);
    expect(await q.getMemberBalance(old, 1)).toBe(0); // was -0.0000000000000036 with euro amounts
    expect((await q.getAdminById(old, 1))?.default_password).toBe(1);
  });
});

describe('balances', () => {
  it('are exact: 10,10 + 20,20 - 30,30 = 0', async () => {
    const id = await member('Άννα');
    await tx(id, 'charge', 1010);
    await tx(id, 'charge', 2020);
    await tx(id, 'payment', 3030);
    expect(await q.getMemberBalance(db, id)).toBe(0);
    expect((await q.listMembersWithBalance(db))[0].balance_cents).toBe(0);
  });

  it('ignore cancelled transactions', async () => {
    const id = await member('Άννα');
    const t = await tx(id, 'charge', 5000);
    await tx(id, 'charge', 2000);
    await q.cancelTransaction(db, t.id, 'λάθος', '2026-01-11');
    expect(await q.getMemberBalance(db, id)).toBe(2000);
  });

  it('list members sorted the Greek way', async () => {
    for (const n of ['Ωρίων', 'Άννα', 'Βασίλης', 'αλέξης']) await member(n);
    expect((await q.listMembersWithBalance(db)).map((m) => m.name)).toEqual(['αλέξης', 'Άννα', 'Βασίλης', 'Ωρίων']);
  });
});

describe('receipts', () => {
  it('get consecutive numbers, only for payments', async () => {
    const id = await member('Άννα');
    expect((await tx(id, 'payment', 100)).receiptNo).toBe(1);
    expect((await tx(id, 'charge', 100)).receiptNo).toBeNull();
    expect((await tx(id, 'payment', 100)).receiptNo).toBe(2);
  });

  it('can never share a number', async () => {
    const id = await member('Άννα');
    await tx(id, 'payment', 100);
    await expect(
      db.runAsync("INSERT INTO transactions (member_id, type, amount_cents, date, receipt_no) VALUES (?, 'payment', 1, '2026-01-01', 1)", id)
    ).rejects.toThrow(/UNIQUE/);
  });

  it('show the balance right after the payment', async () => {
    const id = await member('Άννα');
    await tx(id, 'charge', 5000, '2026-01-01');
    const p = await tx(id, 'payment', 2000, '2026-01-05');
    await tx(id, 'charge', 9900, '2026-02-01'); // later, must not count
    const r = await q.getReceipt(db, p.id);
    expect(r?.balanceAfterCents).toBe(3000);
  });
});

describe('bulk charge', () => {
  it('charges active members only, and the whole batch can be cancelled', async () => {
    const a = await member('Άννα');
    const b = await member('Βασίλης');
    const c = await member('Γιώργος');
    await q.setMemberActive(db, c, false);

    const bulk = { batchId: 'batch-1', amountCents: 20000, date: '2027-01-01', description: 'Ετήσια συνδρομή 2027', createdBy: null, planId: 'year1' };
    expect(await q.bulkCharge(db, bulk)).toBe(2);
    expect(await q.getMemberBalance(db, c)).toBe(0);

    const dup = await q.findBulkWithDescription(db, 'Ετήσια συνδρομή 2027');
    expect(dup).toEqual({ date: '2027-01-01', n: 2 });

    expect(await q.cancelBatch(db, 'batch-1', 'λάθος', '2027-01-02')).toBe(2);
    expect(await q.getMemberBalance(db, a)).toBe(0);
    expect(await q.getMemberBalance(db, b)).toBe(0);
    expect(await q.findBulkWithDescription(db, 'Ετήσια συνδρομή 2027')).toBeNull();
  });
});

describe('members', () => {
  it('detect a taken member number, except for the member itself', async () => {
    const id = await member('Άννα', '001');
    expect(await q.memberNoTaken(db, '001')).toBe(true);
    expect(await q.memberNoTaken(db, '001', id)).toBe(false);
    expect(await q.memberNoTaken(db, '002')).toBe(false);
  });
});

describe('club settings', () => {
  it('start with the demo values and can be saved', async () => {
    expect((await q.getClub(db)).afm).toBe('000000000');
    await q.saveClub(db, { ...(await q.getClub(db)), name: 'Ν.Ο. Test' });
    expect((await q.getClub(db)).name).toBe('Ν.Ο. Test');
  });
});

describe('backup', () => {
  it('restores exactly what was saved', async () => {
    const id = await member('Άννα', '001');
    await tx(id, 'charge', 1234);
    await q.saveClub(db, { ...(await q.getClub(db)), name: 'Ν.Ο. Test' });
    const text = JSON.stringify(await buildBackup(db));

    const other = openTestDb();
    await initDb(other);
    await restoreBackup(other, parseBackup(text));
    expect(await q.getMemberBalance(other, id)).toBe(1234);
    expect((await q.getClub(other)).name).toBe('Ν.Ο. Test');
  });

  it('reads old version 1 files (amounts in euros)', async () => {
    const v1 = {
      app: 'saildues',
      version: 1,
      created: '2026-12-08T10:00:00.000Z',
      admins: [{ id: 1, username: 'admin', password_hash: 'x', salt: 'y', created_at: '2026-12-08' }],
      plans: [{ id: 'year1', name: 'Ετήσια', months: 12, price: 200, sort: 1 }],
      members: [{ id: 1, name: 'Άννα', member_no: '001', phone: null, email: null, active: 1, created_at: '2026-01-01' }],
      transactions: [{ id: 1, member_id: 1, type: 'charge', amount: 10.1, date: '2026-01-01', description: null, receipt_no: null, created_by: 1, plan_id: null, cancelled: 0 }],
    };
    const b = parseBackup(JSON.stringify(v1));
    expect(b.transactions[0].amount_cents).toBe(1010);
    expect(b.plans[0].price_cents).toBe(20000);
    await restoreBackup(db, b);
    expect(await q.getMemberBalance(db, 1)).toBe(1010);
  });

  it('a failed restore changes nothing', async () => {
    const id = await member('Άννα');
    const backup = await buildBackup(db);
    backup.plans.push({ ...backup.plans[0] }); // duplicate plan id: the insert fails half way
    await expect(restoreBackup(db, backup)).rejects.toThrow();
    expect((await q.getMember(db, id))?.name).toBe('Άννα');
  });
});
