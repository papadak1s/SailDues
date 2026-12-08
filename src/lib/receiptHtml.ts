import { CLUB } from '../config/club';
import { euro, isoToGR } from '../db/database';

export type ReceiptData = {
  receiptNo: number;
  date: string; // YYYY-MM-DD
  amount: number;
  description: string | null;
  memberName: string;
  memberNo: string | null;
  balanceAfter: number; // member's balance after this payment
  cancelled: number; // 1 = the payment was cancelled
};

// Protects against names containing < > & that would break the HTML
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function balanceText(b: number) {
  if (b > 0) return `Υπόλοιπο οφειλής: ${euro(b)}`;
  if (b < 0) return `Πιστωτικό υπόλοιπο: ${euro(-b)}`;
  return 'Εξοφλημένο';
}

export function receiptHtml(d: ReceiptData) {
  const clubLines = [
    CLUB.address,
    [CLUB.afm && `ΑΦΜ: ${CLUB.afm}`, CLUB.doy && `ΔΟΥ: ${CLUB.doy}`].filter(Boolean).join(' · '),
    [CLUB.phone && `Τηλ.: ${CLUB.phone}`, CLUB.email].filter(Boolean).join(' · '),
  ]
    .filter(Boolean)
    .map((line) => `<p>${esc(line)}</p>`)
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Απόδειξη ${d.receiptNo}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #222; padding: 32px; }
  .box { border: 2px solid #0d47a1; border-radius: 8px; padding: 24px; max-width: 640px; margin: 0 auto; }
  .club { text-align: center; border-bottom: 1px solid #ccc; padding-bottom: 12px; }
  .club h1 { margin: 0 0 6px; font-size: 20px; color: #0d47a1; }
  .club p { margin: 2px 0; font-size: 12px; color: #555; }
  h2 { text-align: center; font-size: 18px; margin: 20px 0 4px; letter-spacing: 1px; }
  .no { text-align: center; font-size: 14px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  td { padding: 8px 4px; border-bottom: 1px solid #eee; }
  td.l { color: #555; width: 40%; }
  .amount { font-size: 22px; font-weight: bold; }
  .sign { display: flex; justify-content: space-between; margin-top: 56px; font-size: 13px; }
  .sign div { text-align: center; width: 40%; border-top: 1px solid #333; padding-top: 4px; }
  .note { margin-top: 24px; font-size: 10px; color: #888; text-align: center; }
  .cancelled { text-align: center; color: #c62828; border: 3px solid #c62828; border-radius: 6px;
    font-size: 26px; font-weight: bold; letter-spacing: 4px; padding: 6px; margin-bottom: 16px; }
</style>
</head>
<body>
  <div class="box">
    ${d.cancelled ? '<div class="cancelled">ΑΚΥΡΩΜΕΝΗ</div>' : ''}
    <div class="club">
      <h1>${esc(CLUB.name)}</h1>
      ${clubLines}
    </div>

    <h2>ΑΠΟΔΕΙΞΗ ΕΙΣΠΡΑΞΗΣ</h2>
    <div class="no">Αρ. <b>${d.receiptNo}</b> &nbsp;·&nbsp; ${isoToGR(d.date)}</div>

    <table>
      <tr><td class="l">Ελήφθη από</td><td><b>${esc(d.memberName)}</b></td></tr>
      ${d.memberNo ? `<tr><td class="l">Αρ. μητρώου</td><td>${esc(d.memberNo)}</td></tr>` : ''}
      <tr><td class="l">Ποσό</td><td class="amount">${euro(d.amount)}</td></tr>
      <tr><td class="l">Αιτιολογία</td><td>${esc(d.description || 'Πληρωμή')}</td></tr>
      <tr><td class="l">Κατάσταση λογαριασμού</td><td>${balanceText(d.balanceAfter)}</td></tr>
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