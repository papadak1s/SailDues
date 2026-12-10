import { describe, expect, it } from '@jest/globals';
import { formatDateInput, formatPhone, initials, upperNoAccents } from '@/lib/format';

describe('formatPhone', () => {
  it('groups Greek numbers', () => {
    expect(formatPhone('6912345678')).toBe('691 234 5678');
    expect(formatPhone('+306912345678')).toBe('+30 691 234 5678');
  });
  it('leaves other formats as they are', () => {
    expect(formatPhone('12345')).toBe('12345');
    expect(formatPhone(null)).toBe('');
  });
});

describe('formatDateInput', () => {
  it('adds slashes while typing', () => {
    expect(formatDateInput('0')).toBe('0');
    expect(formatDateInput('081')).toBe('08/1');
    expect(formatDateInput('08122026')).toBe('08/12/2026');
    expect(formatDateInput('08/12/20269')).toBe('08/12/2026');
  });
  it('drops letters', () => {
    expect(formatDateInput('08a12')).toBe('08/12');
  });
});

describe('initials', () => {
  it('takes first and last name', () => {
    expect(initials('Μαρία Κωνσταντίνου')).toBe('ΜΚ');
    expect(initials('anna')).toBe('A');
    expect(initials('Γιώργος Α. Παπάς')).toBe('ΓΠ');
  });
});

describe('upperNoAccents', () => {
  it('drops Greek accents in capitals', () => {
    expect(upperNoAccents('Ιστορικό κινήσεων')).toBe('ΙΣΤΟΡΙΚΟ ΚΙΝΗΣΕΩΝ');
    expect(upperNoAccents('Εξοφλημένο')).toBe('ΕΞΟΦΛΗΜΕΝΟ');
    expect(upperNoAccents('Ιστιοπλοϊκός')).toBe('ΙΣΤΙΟΠΛΟΪΚΟΣ');
  });
});
