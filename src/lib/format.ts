// Display helpers (they only change how things look, never what is stored)

// Money is stored in cents (whole numbers), so sums are always exact.
// 123450 -> "1.234,50 €", -5000 -> "-50,00 €"
export function euro(cents: number): string {
  const abs = Math.abs(Math.round(cents));
  const whole = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const dec = String(abs % 100).padStart(2, '0');
  return `${cents < 0 ? '-' : ''}${whole},${dec} €`;
}

// Cents to what goes in an amount input box: 1250 -> "12,50"
export function centsToInput(cents: number): string {
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`;
}

// "6912345678" -> "691 234 5678", "+306912345678" -> "+30 691 234 5678"
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const p = phone.replace(/[\s-]/g, '');
  const m = p.match(/^(\+\d{2})?(\d{3})(\d{3})(\d{4})$/);
  if (!m) return phone;
  return [m[1], m[2], m[3], m[4]].filter(Boolean).join(' ');
}

// Adds the slashes while typing a date: "0812" -> "08/12", "08122026" -> "08/12/2026"
export function formatDateInput(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

// Initials for the round avatar: "Μαρία Κωνσταντίνου" -> "ΜΚ"
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return upperNoAccents(first + last);
}

// Greek capitals are written without accents: "Ιστορικό κινήσεων" -> "ΙΣΤΟΡΙΚΟ ΚΙΝΗΣΕΩΝ"
// (textTransform: 'uppercase' keeps the accents, which is wrong in Greek)
export function upperNoAccents(s: string): string {
  // Removes only the stress mark (U+0301) and keeps the diaeresis: "Ιστιοπλοϊκός" -> "ΙΣΤΙΟΠΛΟΪΚΟΣ"
  return s.normalize('NFD').replace(/́/g, '').toUpperCase().normalize('NFC');
}

// For searching: no accents, no case. "Μαρία" and "μαρια" both become "μαρια"
export function searchKey(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

// Sorts Greek names correctly (accents and case ignored): Άννα, Βασίλης, Γιώργος
export function compareNames(a: string, b: string): number {
  return a.localeCompare(b, 'el', { sensitivity: 'base' });
}

// Escapes text for HTML / XML, so names with < > & " ' can't break the document
export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
