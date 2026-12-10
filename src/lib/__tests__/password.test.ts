/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { createHash, pbkdf2Sync } from 'node:crypto';
import { checkPassword, hashPassword, pbkdf2Sha256, sha256Hex } from '@/lib/password';

const hex = (b: Uint8Array) => Buffer.from(b).toString('hex');

describe('sha256Hex', () => {
  it.each(['', 'abc', 'Ελληνικά', 'x'.repeat(200)])('matches Node for "%s"', (s) => {
    expect(sha256Hex(s)).toBe(createHash('sha256').update(s).digest('hex'));
  });
});

describe('pbkdf2Sha256', () => {
  it.each([
    ['password', 'salt', 1],
    ['sail2026', 'a31e98d3-0b76-48c5-9a87-de8e693dce51', 1000],
    ['κωδικός με ελληνικά', 'σαλτ', 50],
    ['k'.repeat(100), 's', 3], // keys longer than 64 bytes are hashed first
  ] as const)('matches Node for %s / %s / %i', (pw, salt, n) => {
    expect(hex(pbkdf2Sha256(pw, salt, n))).toBe(pbkdf2Sync(pw, salt, n, 32, 'sha256').toString('hex'));
  });
});

describe('checkPassword', () => {
  it('accepts the right password and rejects a wrong one', () => {
    const stored = hashPassword('sail2026', 'salt-1', 100);
    expect(checkPassword('sail2026', 'salt-1', stored).ok).toBe(true);
    expect(checkPassword('sail2027', 'salt-1', stored).ok).toBe(false);
  });
  it('accepts the old SHA-256 format and asks for an upgrade', () => {
    const old = createHash('sha256').update('salt-1:sail2026').digest('hex');
    expect(checkPassword('sail2026', 'salt-1', old)).toEqual({ ok: true, needsUpgrade: true });
    expect(checkPassword('wrong', 'salt-1', old)).toEqual({ ok: false, needsUpgrade: false });
  });
  it('asks for an upgrade when the iteration count is lower than today', () => {
    expect(checkPassword('a', 's', hashPassword('a', 's', 10)).needsUpgrade).toBe(true);
    expect(checkPassword('a', 's', hashPassword('a', 's')).needsUpgrade).toBe(false);
  });
});
