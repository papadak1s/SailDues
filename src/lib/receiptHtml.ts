import type { Club } from '@/config/club';
import type { ReceiptRow } from '@/db/queries';
import { isoToGR } from './dates';
import { escapeXml as esc, euro } from './format';

// A receipt is a printed document: white "paper" with dark text, even when the app is in dark mode.
// The same colors are used by the on-screen preview (receipt/[id].tsx) and the PDF below.
export const PAPER = {
  bg: '#ffffff',
  text: '#14202b',
  muted: '#5b6b7a',
  line: '#e3e8ee',
  accent: '#0b4f8a', // the app's primary blue
  danger: '#c0392b',
};

export function balanceText(cents: number) {
  if (cents > 0) return `Υπόλοιπο οφειλής: ${euro(cents)}`;
  if (cents < 0) return `Πιστωτικό υπόλοιπο: ${euro(-cents)}`;
  return 'Εξοφλημένο';
}

// "ΑΦΜ: 000000000 · ΔΟΥ: Demo" style lines under the club name (empty parts are skipped)
export function clubLines(club: Club): string[] {
  return [
    club.address,
    [club.afm && `ΑΦΜ: ${club.afm}`, club.doy && `ΔΟΥ: ${club.doy}`].filter(Boolean).join(' · '),
    [club.phone && `Τηλ.: ${club.phone}`, club.email].filter(Boolean).join(' · '),
  ].filter(Boolean);
}

// Every value that comes from the database is escaped: a backup file can contain anything.
export function receiptHtml(d: ReceiptRow, club: Club) {
  const lines = clubLines(club)
    .map((line) => `<p>${esc(line)}</p>`)
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Απόδειξη ${esc(String(d.receiptNo))}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: ${PAPER.text}; padding: 32px; }
  .box { border: 2px solid ${PAPER.accent}; border-radius: 8px; padding: 24px; max-width: 640px; margin: 0 auto; }
  .club { text-align: center; border-bottom: 1px solid ${PAPER.line}; padding-bottom: 12px; }
  .club h1 { margin: 0 0 6px; font-size: 20px; color: ${PAPER.accent}; }
  .club p { margin: 2px 0; font-size: 12px; color: ${PAPER.muted}; }
  h2 { text-align: center; font-size: 18px; margin: 20px 0 4px; letter-spacing: 1px; }
  .no { text-align: center; font-size: 14px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  td { padding: 8px 4px; border-bottom: 1px solid ${PAPER.line}; }
  td.l { color: ${PAPER.muted}; width: 40%; }
  .amount { font-size: 22px; font-weight: bold; }
  .sign { display: flex; justify-content: space-between; margin-top: 56px; font-size: 13px; }
  .sign div { text-align: center; width: 40%; border-top: 1px solid ${PAPER.text}; padding-top: 4px; }
  .note { margin-top: 24px; font-size: 10px; color: ${PAPER.muted}; text-align: center; }
  .cancelled { text-align: center; color: ${PAPER.danger}; border: 3px solid ${PAPER.danger}; border-radius: 6px;
    font-size: 26px; font-weight: bold; letter-spacing: 4px; padding: 6px; margin-bottom: 16px; }
</style>
</head>
<body>
  <div class="box">
    ${d.cancelled ? '<div class="cancelled">ΑΚΥΡΩΜΕΝΗ</div>' : ''}
    <div class="club">
      <h1>${esc(club.name)}</h1>
      ${lines}
    </div>

    <h2>ΑΠΟΔΕΙΞΗ ΕΙΣΠΡΑΞΗΣ</h2>
    <div class="no">Αρ. <b>${esc(String(d.receiptNo))}</b> &nbsp;·&nbsp; ${esc(isoToGR(d.date))}</div>

    <table>
      <tr><td class="l">Ελήφθη από</td><td><b>${esc(d.memberName)}</b></td></tr>
      ${d.memberNo ? `<tr><td class="l">Αρ. μητρώου</td><td>${esc(d.memberNo)}</td></tr>` : ''}
      <tr><td class="l">Ποσό</td><td class="amount">${esc(euro(d.amountCents))}</td></tr>
      <tr><td class="l">Αιτιολογία</td><td>${esc(d.description || 'Πληρωμή')}</td></tr>
      <tr><td class="l">Κατάσταση λογαριασμού</td><td>${esc(balanceText(d.balanceAfterCents))}</td></tr>
    </table>

    <div class="sign">
      <div>Ο Καταβάλλων</div>
      <div>Ο Εισπράξας / Ταμίας</div>
    </div>

    <div class="note">Εσωτερικό παραστατικό είσπραξης του ομίλου.</div>
  </div>
</body>
</html>`;
}
