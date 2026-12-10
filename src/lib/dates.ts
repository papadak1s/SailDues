// Dates are typed and shown as "08/12/2026" (Greek order) and stored as "2026-12-08" (ISO),
// which sorts correctly as text in the database.

const pad = (n: number) => String(n).padStart(2, '0');

// Today's date as "08/12/2026"
export function todayGR() {
  const d = new Date();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

// Today's date as "2026-12-08"
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// The range of years the app accepts, so a typo like 20026 or 1026 is caught
export const MIN_YEAR = 2000;
export const MAX_YEAR = 2100;

// "08/12/2026" -> "2026-12-08" (null if it's not a real date, e.g. 31/02/2026)
export function grToISO(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

// "2026-12-08" -> "08/12/2026"
export function isoToGR(s: string) {
  const [y, m, d] = s.split('-');
  return `${d}/${m}/${y}`;
}

// Whole days between two ISO date-times (or dates); used for "last backup X days ago"
export function daysBetween(fromIso: string, to: Date = new Date()): number {
  const from = new Date(fromIso);
  return Math.floor((to.getTime() - from.getTime()) / 86_400_000);
}
