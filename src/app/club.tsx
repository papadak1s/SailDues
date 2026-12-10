import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import QueryState from '@/components/ui/QueryState';
import Screen from '@/components/ui/Screen';
import TextField from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import type { Club } from '@/config/club';
import { getClub, saveClub } from '@/db/queries';
import { useAction } from '@/hooks/useAction';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { LIMITS, validateEmail } from '@/lib/validation';
import { spacing } from '@/theme';

// The club's details, printed on every receipt and used in SMS reminders
export default function ClubScreen() {
  const query = useFocusQuery(getClub);
  return (
    <QueryState query={query} notFound="">
      {(club) => <ClubForm initial={club} />}
    </QueryState>
  );
}

const FIELDS: { key: keyof Club; label: string; required?: boolean; placeholder?: string }[] = [
  { key: 'name', label: 'Επωνυμία ομίλου', required: true, placeholder: 'π.χ. Ναυτικός Όμιλος ...' },
  { key: 'address', label: 'Διεύθυνση', placeholder: 'Οδός, αριθμός, πόλη, Τ.Κ.' },
  { key: 'afm', label: 'ΑΦΜ' },
  { key: 'doy', label: 'ΔΟΥ' },
  { key: 'phone', label: 'Τηλέφωνο' },
  { key: 'email', label: 'Email' },
];

function ClubForm({ initial }: { initial: Club }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();
  const save = useAction();
  const [club, setClub] = useState<Club>(initial);

  function submit() {
    const c = Object.fromEntries(Object.entries(club).map(([k, v]) => [k, v.trim()])) as Club;
    if (!c.name) {
      save.setError('Η επωνυμία του ομίλου είναι υποχρεωτική.');
      return;
    }
    if (c.afm && !/^\d{9}$/.test(c.afm)) {
      save.setError('Ο ΑΦΜ πρέπει να έχει 9 ψηφία.');
      return;
    }
    const emailError = validateEmail(c.email);
    if (emailError) {
      save.setError(emailError);
      return;
    }
    save.run(async () => {
      await saveClub(db, c);
      toast('Τα στοιχεία του ομίλου αποθηκεύτηκαν');
      router.back();
    });
  }

  return (
    <Screen>
      <Banner tone="info">Τα στοιχεία αυτά τυπώνονται σε κάθε απόδειξη και στο SMS υπενθύμισης οφειλής.</Banner>

      <Card style={{ marginTop: spacing.lg }}>
        {FIELDS.map((f, i) => (
          <TextField
            key={f.key}
            label={f.label}
            required={f.required}
            value={club[f.key]}
            onChangeText={(v) => setClub({ ...club, [f.key]: v })}
            placeholder={f.placeholder}
            maxLength={LIMITS.clubField}
            keyboardType={f.key === 'email' ? 'email-address' : f.key === 'phone' || f.key === 'afm' ? 'phone-pad' : 'default'}
            autoCapitalize={f.key === 'email' ? 'none' : 'sentences'}
            containerStyle={i === 0 ? { marginTop: 0 } : undefined}
          />
        ))}
      </Card>

      {save.error ? <Banner tone="danger" style={{ marginTop: spacing.lg }}>{save.error}</Banner> : null}

      <Button title="Αποθήκευση" icon="check" onPress={submit} loading={save.busy} style={{ marginTop: spacing.xl }} />
    </Screen>
  );
}
