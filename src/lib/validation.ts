// All input rules in one place. Each function returns an error message, or null if the value is OK.

export const LIMITS = {
  name: 60,
  memberNo: 20,
  phone: 20,
  email: 80,
  description: 100,
  amount: 10,
  username: 20,
  password: 64,
  clubField: 120,
};

// Username of the administrator account: 3-20 Latin letters, digits, dot, dash, underscore
export function validateUsername(raw: string): string | null {
  const u = raw.trim();
  if (u.length < 3) return 'Το όνομα χρήστη πρέπει να έχει τουλάχιστον 3 χαρακτήρες.';
  if (!/^[A-Za-z0-9._-]+$/.test(u)) return 'Το όνομα χρήστη μπορεί να έχει μόνο λατινικά γράμματα, αριθμούς, τελεία, παύλα και κάτω παύλα.';
  return null;
}

// Name:
export function validateName(raw: string): string | null {
  const name = raw.trim();
  if (!name) return 'Το ονοματεπώνυμο είναι υποχρεωτικό.';
  if (/\d/.test(name)) return 'Το ονοματεπώνυμο δεν μπορεί να έχει αριθμούς.';
  if (/[^\p{L}\s.'-]/u.test(name)) {
    return 'Το ονοματεπώνυμο μπορεί να έχει μόνο γράμματα, κενά, τελεία και παύλα.';
  }
  if (name.replace(/[^\p{L}]/gu, '').length < 2) return 'Το ονοματεπώνυμο είναι πολύ μικρό.';
  return null;
}

// Email (optional: children or older members may not have one):
export function validateEmail(raw: string): string | null {
  const email = raw.trim();
  if (!email) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return 'Μη έγκυρο email. Πρέπει να είναι της μορφής onoma@domain.gr.';
  }
  return null;
}

// Phone:
export function validatePhone(raw: string): string | null {
  const phone = raw.replace(/[\s-]/g, '');
  if (!phone) return 'Το τηλέφωνο είναι υποχρεωτικό.';
  if (!/^\+?\d{10,15}$/.test(phone)) return 'Το τηλέφωνο πρέπει να έχει 10 έως 15 ψηφία.';
  return null;
}

// Member number:
export function validateMemberNo(raw: string): string | null {
  const no = raw.trim();
  if (!no) return 'Ο αριθμός μητρώου είναι υποχρεωτικός.';
  if (!/^[\p{L}\p{N}-]+$/u.test(no)) return 'Ο αριθμός μητρώου μπορεί να έχει μόνο γράμματα, αριθμούς και παύλα.';
  return null;
}

// Amount: required, positive number, up to 2 decimals. Accepts "12,50" and "12.50".
// Returns cents (a whole number), so no rounding errors: "12,5" -> 1250
export function parseAmount(raw: string): { ok: true; cents: number } | { ok: false; error: string } {
  const s = raw.trim();
  if (!s) return { ok: false, error: 'Το ποσό είναι υποχρεωτικό.' };
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(s)) {
    return { ok: false, error: 'Το ποσό πρέπει να είναι θετικός αριθμός με έως 2 δεκαδικά, π.χ. 50 ή 12,50.' };
  }
  const [whole, dec = ''] = s.split(/[.,]/);
  const cents = Number(whole) * 100 + Number(dec.padEnd(2, '0'));
  if (!(cents > 0)) return { ok: false, error: 'Το ποσό πρέπει να είναι μεγαλύτερο από 0.' };
  return { ok: true, cents };
}

// Use in onChangeText of amount fields: lets the user type only digits , and .
export function amountChars(v: string) {
  return v.replace(/[^0-9.,]/g, '');
}

// New admin password: at least 8 characters, with at least one letter and one number
export function validateNewPassword(pw: string): string | null {
  if (pw.length < 8) return 'Ο νέος κωδικός πρέπει να έχει τουλάχιστον 8 χαρακτήρες.';
  if (!/\d/.test(pw) || !/\p{L}/u.test(pw)) return 'Ο νέος κωδικός πρέπει να έχει τουλάχιστον ένα γράμμα και έναν αριθμό.';
  return null;
}
