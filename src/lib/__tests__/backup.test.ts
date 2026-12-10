import { describe, expect, it } from '@jest/globals';
import { parseBackup } from '@/lib/backup';

const valid = {
  app: 'saildues',
  version: 2,
  created: '2026-12-08T10:00:00.000Z',
  admins: [{ id: 1, username: 'admin', password_hash: 'x', salt: 'y', default_password: 0, created_at: '2026-12-08' }],
  plans: [{ id: 'year1', name: 'Ετήσια', months: 12, price_cents: 20000, sort: 1 }],
  members: [{ id: 1, name: 'Άννα', member_no: '001', phone: null, email: null, active: 1, created_at: '2026-01-01' }],
  transactions: [
    { id: 1, member_id: 1, type: 'payment', amount_cents: 500, date: '2026-01-01', description: null, receipt_no: 1, created_by: 1, plan_id: null, cancelled: 0 },
  ],
  settings: [
    { key: 'club_name', value: 'Ν.Ο. Test' },
    { key: 'login_locked_until', value: '999' }, // device-only, must be dropped
  ],
};
const json = (o: unknown) => JSON.stringify(o);
const withTx = (patch: object) => ({ ...valid, transactions: [{ ...valid.transactions[0], ...patch }] });

describe('parseBackup', () => {
  it('accepts a valid backup and drops device-only settings', () => {
    const b = parseBackup(json(valid));
    expect(b.members).toHaveLength(1);
    expect(b.settings).toEqual([{ key: 'club_name', value: 'Ν.Ο. Test' }]);
  });
  it('rejects text that is not JSON', () => {
    expect(() => parseBackup('hello')).toThrow(/JSON/);
  });
  it('rejects JSON from another app', () => {
    expect(() => parseBackup(json({ ...valid, app: 'other' }))).toThrow();
  });
  it('rejects files from a newer version', () => {
    expect(() => parseBackup(json({ ...valid, version: 99 }))).toThrow(/νεότερη/);
  });
  it('needs exactly one admin', () => {
    expect(() => parseBackup(json({ ...valid, admins: [] }))).toThrow(/διαχειριστή/);
  });
  it.each([
    ['a negative amount', { amount_cents: -5 }],
    ['a fractional cent', { amount_cents: 5.5 }],
    ['an unknown type', { type: 'gift' }],
    ['a missing member', { member_id: 42 }],
    ['an unknown plan', { plan_id: 'nope' }],
    ['a bad date', { date: '1/1/2026' }],
    // Security: text after the date would reach the printed receipt
    ['HTML after the date', { date: '2026-01-01<img src=x onerror=alert(1)>' }],
  ])('rejects a transaction with %s', (_, patch) => {
    expect(() => parseBackup(json(withTx(patch)))).toThrow(/κίνηση/);
  });
  it('rejects two payments with the same receipt number', () => {
    const t = valid.transactions[0];
    expect(() => parseBackup(json({ ...valid, transactions: [t, { ...t, id: 2 }] }))).toThrow(/απόδειξης/);
  });
  it('rejects members without a name or with a duplicate id', () => {
    const m = valid.members[0];
    expect(() => parseBackup(json({ ...valid, members: [{ ...m, name: ' ' }] }))).toThrow(/μέλος/);
    expect(() => parseBackup(json({ ...valid, members: [m, m] }))).toThrow(/μέλος/);
  });
});
