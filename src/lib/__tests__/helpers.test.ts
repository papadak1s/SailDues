import { describe, expect, it } from '@jest/globals';
import { daysBetween, grToISO, isoToGR } from '@/lib/dates';
import { centsToInput, compareNames, escapeXml, euro, searchKey } from '@/lib/format';
import { checkCharge, yearOf } from '@/lib/charge';
import { balanceText, receiptHtml } from '@/lib/receiptHtml';
import { DEFAULT_CLUB } from '@/config/club';

describe('dates', () => {
  it('converts Greek dates to ISO and back', () => {
    expect(grToISO('8/12/2026')).toBe('2026-12-08');
    expect(isoToGR('2026-12-08')).toBe('08/12/2026');
  });
  it.each(['31/02/2026', '00/01/2026', '15/13/2026', '2026-12-08', 'abc', '01/01/1999'])('rejects %s', (s) => {
    expect(grToISO(s)).toBeNull();
  });
  it('accepts 29 February only in leap years', () => {
    expect(grToISO('29/02/2028')).toBe('2028-02-29');
    expect(grToISO('29/02/2027')).toBeNull();
  });
  it('counts whole days', () => {
    expect(daysBetween('2026-12-01T10:00:00Z', new Date('2026-12-11T09:00:00Z'))).toBe(9);
  });
});

describe('euro (cents)', () => {
  it('uses a comma, two decimals and a dot for thousands', () => {
    expect(euro(1250)).toBe('12,50 €');
    expect(euro(123450)).toBe('1.234,50 €');
    expect(euro(100000000)).toBe('1.000.000,00 €');
    expect(euro(0)).toBe('0,00 €');
    expect(euro(-5)).toBe('-0,05 €');
  });
  it('turns cents into input text', () => {
    expect(centsToInput(2000)).toBe('20,00');
    expect(centsToInput(5)).toBe('0,05');
  });
});

describe('search and sort', () => {
  it('ignores accents and case', () => {
    expect(searchKey('Μαρία ΠΑΠΑΔΆΚΗ')).toBe(searchKey('μαρια παπαδακη'));
  });
  it('sorts Greek names alphabetically, accents ignored', () => {
    expect(['Ωρίων', 'Άννα', 'Βασίλης', 'αλέξης'].sort(compareNames)).toEqual(['αλέξης', 'Άννα', 'Βασίλης', 'Ωρίων']);
  });
});

describe('escapeXml', () => {
  it('escapes HTML/XML special characters', () => {
    expect(escapeXml(`<b>"Tom" & 'Jerry'</b>`)).toBe('&lt;b&gt;&quot;Tom&quot; &amp; &apos;Jerry&apos;&lt;/b&gt;');
  });
});

describe('checkCharge', () => {
  const plan = { id: 'year1', name: 'Ετήσια', months: 12, price_cents: 20000, sort: 1 };
  it('uses the plan price', () => {
    expect(checkCharge({ plan, amount: '', date: '01/01/2027', description: '', descriptionRequired: false })).toEqual({
      ok: true,
      amountCents: 20000,
      isoDate: '2027-01-01',
      description: null,
    });
  });
  it('checks a custom amount, the date and the description', () => {
    expect(checkCharge({ plan: null, amount: 'x', date: '01/01/2027', description: 'a', descriptionRequired: true }).ok).toBe(false);
    expect(checkCharge({ plan: null, amount: '5', date: '32/01/2027', description: 'a', descriptionRequired: true }).ok).toBe(false);
    expect(checkCharge({ plan: null, amount: '5', date: '01/01/2027', description: ' ', descriptionRequired: true }).ok).toBe(false);
  });
  it('takes the year from the chosen date', () => {
    expect(yearOf('15/01/2031')).toBe(2031);
    expect(yearOf('15/0')).toBe(new Date().getFullYear());
  });
});

describe('receiptHtml', () => {
  const receipt = {
    type: 'payment' as const,
    receiptNo: 7,
    date: '2026-12-08',
    amountCents: 5000,
    description: '<script>alert(1)</script>',
    memberName: 'Ο "Μάκης" & Σία',
    memberNo: '001',
    cancelled: 0,
    balanceAfterCents: 0,
  };
  it('escapes member text so it cannot break the document', () => {
    const html = receiptHtml(receipt, DEFAULT_CLUB);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&quot;Μάκης&quot; &amp; Σία');
    expect(html).toContain('50,00 €');
  });
  it('escapes the date too, even if a bad one is in the database', () => {
    const html = receiptHtml({ ...receipt, date: '2026-01-01<img src=x onerror=alert(1)>' }, DEFAULT_CLUB);
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });
  it('describes the balance', () => {
    expect(balanceText(1000)).toMatch(/οφειλής: 10,00/);
    expect(balanceText(-1000)).toMatch(/Πιστωτικό/);
    expect(balanceText(0)).toBe('Εξοφλημένο');
  });
});
