// Checks the inputs of a charge or payment form (one place for the single and the bulk charge)
import type { Plan } from '@/db/types';
import { grToISO } from './dates';
import { parseAmount } from './validation';

export type ChargeInput = {
  plan: Plan | null; // null = custom amount typed by the user
  amount: string;
  date: string; // as typed, DD/MM/YYYY
  description: string;
  descriptionRequired: boolean;
  descriptionHint?: string; // e.g. "π.χ. «Ετήσια συνδρομή 2027»"
};

export type CheckedCharge = { ok: true; amountCents: number; isoDate: string; description: string | null };

export function checkCharge(c: ChargeInput): CheckedCharge | { ok: false; error: string } {
  let amountCents: number;
  if (c.plan) {
    amountCents = c.plan.price_cents;
  } else {
    const r = parseAmount(c.amount);
    if (!r.ok) return r;
    amountCents = r.cents;
  }
  const isoDate = grToISO(c.date);
  if (!isoDate) {
    return { ok: false, error: 'Μη έγκυρη ημερομηνία. Γράψε τη με τη μορφή ΗΗ/ΜΜ/ΕΕΕΕ, π.χ. 08/12/2026.' };
  }
  const description = c.description.trim();
  if (c.descriptionRequired && !description) {
    return { ok: false, error: `Γράψε αιτιολογία${c.descriptionHint ? `, ${c.descriptionHint}` : ''}.` };
  }
  return { ok: true, amountCents, isoDate, description: description || null };
}

// The year of a typed date ("08/12/2027" -> 2027), or the current year if it is not complete yet
export function yearOf(dateGR: string): number {
  const iso = grToISO(dateGR);
  return iso ? Number(iso.slice(0, 4)) : new Date().getFullYear();
}
