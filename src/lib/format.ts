// Display helpers (they only change how things look, never what is stored)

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
// (CSS/RN textTransform: 'uppercase' keeps the accents, which is wrong in Greek)
export function upperNoAccents(s: string): string {
  // Removes only the stress mark (U+0301) and keeps the diaeresis: "\u0399\u03c3\u03c4\u03b9\u03bf\u03c0\u03bb\u03bf\u03ca\u03ba\u03cc\u03c2" -> "\u0399\u03a3\u03a4\u0399\u039f\u03a0\u039b\u039f\u03aa\u039a\u039f\u03a3"
  return s.normalize('NFD').replace(/\u0301/g, '').toUpperCase().normalize('NFC');
}
