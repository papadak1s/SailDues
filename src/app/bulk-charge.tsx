import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import PasswordConfirm from '../components/PasswordConfirm';
import Banner from '../components/ui/Banner';
import { OptionRow, SectionTitle } from '../components/ui/bits';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import DateField from '../components/ui/DateField';
import Screen from '../components/ui/Screen';
import TextField from '../components/ui/TextField';
import { useToast } from '../components/ui/Toast';
import { euro, grToISO, Plan, todayGR } from '../db/database';
import { useAuth } from '../lib/auth';
import { amountChars, LIMITS, parseAmount } from '../lib/validation';
import { spacing, type } from '../theme';

const CUSTOM = 'custom';

export default function BulkChargeScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();
  const { admin } = useAuth();

  const [count, setCount] = useState(0);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [choice, setChoice] = useState<string>(CUSTOM);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayGR());
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<{ value: number; isoDate: string } | null>(null);

  useEffect(() => {
    db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM members WHERE active = 1').then((r) =>
      setCount(r?.n ?? 0)
    );
    db.getAllAsync<Plan>('SELECT * FROM plans ORDER BY sort').then((rows) => {
      setPlans(rows);
      // Annual fee is the most common mass charge, so pre-select it
      const annual = rows.find((p) => p.months === 12) ?? rows[0];
      if (annual) {
        setChoice(annual.id);
        setDescription(`${annual.name} ${new Date().getFullYear()}`);
      }
    });
  }, [db]);

  const selectedPlan = plans.find((p) => p.id === choice) ?? null;

  function choose(id: string) {
    setChoice(id);
    setConfirm(null);
    setError('');
    const plan = plans.find((p) => p.id === id);
    setDescription(plan ? `${plan.name} ${new Date().getFullYear()}` : '');
  }

  // Step 1: check the inputs, then show the password confirmation
  function check() {
    setError('');
    let value: number;
    if (selectedPlan) {
      value = selectedPlan.price;
    } else {
      const r = parseAmount(amount);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      value = r.value;
    }
    const isoDate = grToISO(date);
    if (!isoDate) {
      setError('Μη έγκυρη ημερομηνία. Γράψε τη με τη μορφή ΗΗ/ΜΜ/ΕΕΕΕ.');
      return;
    }
    if (!description.trim()) {
      setError('Γράψε αιτιολογία, π.χ. «Ετήσια συνδρομή 2027».');
      return;
    }
    if (count === 0) {
      setError('Δεν υπάρχουν ενεργά μέλη.');
      return;
    }
    setConfirm({ value, isoDate });
  }

  // Step 2: one charge for every active member, in one statement
  async function apply() {
    if (!confirm) return;
    await db.runAsync(
      `INSERT INTO transactions (member_id, type, amount, date, description, created_by, plan_id)
       SELECT id, 'charge', ?, ?, ?, ?, ? FROM members WHERE active = 1`,
      confirm.value,
      confirm.isoDate,
      description.trim(),
      admin?.id ?? null,
      selectedPlan?.id ?? null
    );
    toast(`Χρεώθηκαν ${count} μέλη, σύνολο ${euro(count * confirm.value)}`);
    router.dismissTo('/'); // back to the member list
  }

  return (
    <Screen>
      <Banner tone="info">{`Η χρέωση θα περαστεί σε ${count} ${count === 1 ? 'ενεργό μέλος' : 'ενεργά μέλη'}.`}</Banner>

      <SectionTitle>Είδος χρέωσης</SectionTitle>
      {plans.map((p) => (
        <OptionRow key={p.id} label={p.name} right={euro(p.price)} selected={choice === p.id} onPress={() => choose(p.id)} />
      ))}
      <OptionRow label="Άλλο ποσό" selected={choice === CUSTOM} onPress={() => choose(CUSTOM)} />

      <SectionTitle>Στοιχεία</SectionTitle>
      <Card>
        {selectedPlan ? null : (
          <TextField
            label="Ποσό ανά μέλος (€)"
            required
            value={amount}
            onChangeText={(v) => {
              setAmount(amountChars(v));
              setConfirm(null);
            }}
            keyboardType="decimal-pad"
            placeholder="0,00"
            maxLength={LIMITS.amount}
            inputStyle={{ ...type.amount, fontSize: 26 }}
            containerStyle={{ marginTop: 0 }}
          />
        )}
        <DateField
          value={date}
          onChange={(v) => {
            setDate(v);
            setConfirm(null);
          }}
        />
        <TextField
          label="Αιτιολογία"
          required
          value={description}
          onChangeText={(v) => {
            setDescription(v);
            setConfirm(null);
          }}
          maxLength={LIMITS.description}
        />
      </Card>

      {error ? <Banner tone="danger" style={{ marginTop: spacing.lg }}>{error}</Banner> : null}

      {confirm ? (
        <PasswordConfirm
          danger
          title="Επιβεβαίωση μαζικής χρέωσης"
          message={`${count} μέλη × ${euro(confirm.value)} = ${euro(count * confirm.value)}\n«${description.trim()}»\n\nΑν γίνει λάθος, κάθε χρέωση ακυρώνεται χωριστά από την καρτέλα του μέλους.`}
          confirmLabel="Καταχώρηση"
          onConfirm={apply}
          onCancel={() => setConfirm(null)}
        />
      ) : (
        <Button title="Συνέχεια" icon="chevron" onPress={check} style={{ marginTop: spacing.xl }} />
      )}
    </Screen>
  );
}
