import { describe, expect, it } from '@jest/globals';
import { euro, grToISO, isoToGR } from '../../db/database';
import { parseBackup } from '../backup';
import { csvCell, toCsv } from '../csv';

describe('dates', () => {
  it('converts Greek dates to ISO and back', () => {
    expect(grToISO('8/12/2026')).toBe('2026-12-08');
    expect(isoToGR('2026-12-08')).toBe('08/12/2026');
  });
  it.each(['31/02/2026', '00/01/2026', '15/13/2026', '2026-12-08', 'abc'])('rejects %s', (s) => {
    expect(grToISO(s)).toBeNull();
  });
  it('accepts 29 February only in leap years', () => {
    expect(grToISO('29/02/2028')).toBe('2028-02-29');
    expect(grToISO('29/02/2027')).toBeNull();
  });
});

describe('euro', () => {
  it('uses a comma and two decimals', () => {
    expect(euro(12.5)).toBe('12,50 €');
  });
});

describe('csv', () => {
  it('quotes cells that contain ; or quotes', () => {
    expect(csvCell('a;b')).toBe('"a;b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell(null)).toBe('');
    expect(csvCell(12.5)).toBe('12,50');
  });
  it('starts with a BOM so Excel reads Greek', () => {
    const csv = toCsv(['Όνομα', 'Ποσό'], [['Νίκος', 10]]);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toContain('Νίκος;10,00');
  });
});

describe('parseBackup', () => {
  const valid = {
    app: 'saildues',
    version: 1,
    created: '2026-12-08T10:00:00.000Z',
    admins: [{ id: 1, username: 'admin', password_hash: 'x', salt: 'y', created_at: '2026-12-08' }],
    plans: [],
    members: [],
    transactions: [],
  };

  it('accepts a valid backup', () => {
    expect(parseBackup(JSON.stringify(valid)).app).toBe('saildues');
  });
  it('rejects text that is not JSON', () => {
    expect(() => parseBackup('hello')).toThrow(/JSON/);
  });
  it('rejects JSON from another app', () => {
    expect(() => parseBackup(JSON.stringify({ ...valid, app: 'other' }))).toThrow();
  });
  it('rejects transactions with a negative amount', () => {
    const bad = { ...valid, transactions: [{ type: 'payment', amount: -5 }] };
    expect(() => parseBackup(JSON.stringify(bad))).toThrow();
  });
});
