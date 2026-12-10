import { useCallback, useState } from 'react';

// Runs a save / delete / export and keeps track of "busy" and the error message,
// so a failing database call always shows a message instead of failing silently.
//   const save = useAction();
//   save.run(async () => { ...; router.back(); });
//   <Button loading={save.busy} />  {save.error ? <Banner tone="danger">{save.error}</Banner> : null}
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async (fn: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, setError, run };
}

// A short Greek message for an unexpected error, with the technical detail at the end
export function errorMessage(e: unknown): string {
  const detail = e instanceof Error ? e.message : String(e);
  if (/UNIQUE constraint failed: transactions\.receipt_no/.test(detail)) {
    return 'Ο αριθμός απόδειξης υπάρχει ήδη. Δοκίμασε ξανά.';
  }
  if (/FOREIGN KEY constraint failed/.test(detail)) {
    return 'Τα στοιχεία δεν ταιριάζουν μεταξύ τους (λείπει μέλος ή πακέτο).';
  }
  return `Κάτι πήγε στραβά και η ενέργεια δεν ολοκληρώθηκε. (${detail})`;
}
