import { describe, expect, it } from '@jest/globals';
import {
  amountChars,
  parseAmount,
  validateEmail,
  validateMemberNo,
  validateName,
  validateNewPassword,
  validatePhone,
  validateUsername,
} from '@/lib/validation';

describe('validateUsername', () => {
  it('accepts Latin letters, digits, dot, dash, underscore', () => {
    expect(validateUsername('club.admin_1')).toBeNull();
  });
  it.each(['ab', 'με ελληνικά', 'a b c', 'admin!'])('rejects "%s"', (u) => {
    expect(validateUsername(u)).not.toBeNull();
  });
});

describe('validateName', () => {
  it('accepts Greek and Latin names', () => {
    expect(validateName('Γιώργος Παπαδόπουλος')).toBeNull();
    expect(validateName('Anna-Maria O\'Neil')).toBeNull();
  });
  it('requires a name', () => {
    expect(validateName('   ')).not.toBeNull();
  });
  it('rejects numbers', () => {
    expect(validateName('Νίκος 2')).toMatch(/αριθμούς/);
  });
  it('rejects other symbols', () => {
    expect(validateName('Νίκος!')).not.toBeNull();
  });
  it('rejects one-letter names', () => {
    expect(validateName('Α')).not.toBeNull();
  });
});

describe('validateEmail', () => {
  it('accepts a normal email', () => {
    expect(validateEmail('info@example.com')).toBeNull();
  });
  it('is optional (empty is OK)', () => {
    expect(validateEmail('  ')).toBeNull();
  });
  it.each(['giorgos.gmail.com', 'giorgos@gmail', 'a b@example.com', '@example.com'])('rejects %s', (email) => {
    expect(validateEmail(email)).not.toBeNull();
  });
});

describe('validatePhone', () => {
  it('accepts 10 digits, spaces and a leading +', () => {
    expect(validatePhone('6912345678')).toBeNull();
    expect(validatePhone('+30 691 234 5678')).toBeNull();
  });
  it('rejects too short numbers', () => {
    expect(validatePhone('12345')).not.toBeNull();
  });
});

describe('validateMemberNo', () => {
  it('accepts letters, digits and hyphen', () => {
    expect(validateMemberNo('ΑΜ-012')).toBeNull();
  });
  it('rejects spaces and symbols', () => {
    expect(validateMemberNo('12 34')).not.toBeNull();
    expect(validateMemberNo('12/34')).not.toBeNull();
  });
});

describe('parseAmount', () => {
  it('accepts comma and dot decimals', () => {
    expect(parseAmount('12,50')).toEqual({ ok: true, cents: 1250 });
    expect(parseAmount('12.5')).toEqual({ ok: true, cents: 1250 });
    expect(parseAmount('200')).toEqual({ ok: true, cents: 20000 });
    expect(parseAmount('0,07')).toEqual({ ok: true, cents: 7 });
    // 1.15 * 100 is 114.99999999999999 in floating point; cents are computed from the digits instead
    expect(parseAmount('1,15')).toEqual({ ok: true, cents: 115 });
  });
  it.each(['', '0', '0,00', '-5', 'abc', '1,234', '12,345', '1.234,50'])('rejects "%s"', (raw) => {
    expect(parseAmount(raw).ok).toBe(false);
  });
});

describe('amountChars', () => {
  it('keeps only digits, comma and dot', () => {
    expect(amountChars('-5abc,5')).toBe('5,5');
  });
});

describe('validateNewPassword', () => {
  it('needs 8+ characters with a letter and a number', () => {
    expect(validateNewPassword('sail2026')).toBeNull();
    expect(validateNewPassword('short1')).not.toBeNull();
    expect(validateNewPassword('onlyletters')).not.toBeNull();
    expect(validateNewPassword('12345678')).not.toBeNull();
  });
});
