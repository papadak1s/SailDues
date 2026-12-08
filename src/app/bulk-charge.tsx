import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import PasswordConfirm from '../components/PasswordConfirm';
import RadioCircle from '../components/RadioCircle';
import { euro, grToISO, Plan, todayGR } from '../db/database';
import { useAuth } from '../lib/auth';
import { amountChars, LIMITS, parseAmount } from '../lib/validation';

const CUSTOM = 'custom';

export default function BulkChargeScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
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
    router.dismissTo('/'); // back to the member list
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.info}>Η χρέωση θα περαστεί σε {count} ενεργά μέλη.</Text>

      <Text style={styles.label}>Είδος χρέωσης</Text>
      {plans.map((p) => (
        <Pressable key={p.id} style={choice === p.id ? styles.optionSelected : styles.option} onPress={() => choose(p.id)}>
          <RadioCircle selected={choice === p.id} />
          <Text style={styles.optionName}>{p.name}</Text>
          <Text style={styles.optionPrice}>{euro(p.price)}</Text>
        </Pressable>
      ))}
      <Pressable style={choice === CUSTOM ? styles.optionSelected : styles.option} onPress={() => choose(CUSTOM)}>
        <RadioCircle selected={choice === CUSTOM} />
        <Text style={styles.optionName}>Άλλο ποσό</Text>
      </Pressable>

      {selectedPlan ? null : (
        <>
          <Text style={styles.label}>Ποσό ανά μέλος (€) *</Text>
          <TextInput
            style={[styles.input, styles.amountInput]}
            value={amount}
            onChangeText={(v) => {
              setAmount(amountChars(v));
              setConfirm(null);
            }}
            keyboardType="decimal-pad"
            placeholder="0,00"
            maxLength={LIMITS.amount}
          />
        </>
      )}

      <Text style={styles.label}>Ημερομηνία (ΗΗ/ΜΜ/ΕΕΕΕ)</Text>
      <TextInput
        style={styles.input}
        value={date}
        onChangeText={(v) => {
          setDate(v);
          setConfirm(null);
        }}
        maxLength={10}
      />

      <Text style={styles.label}>Αιτιολογία *</Text>
      <TextInput
        style={styles.input}
        value={description}
        onChangeText={(v) => {
          setDescription(v);
          setConfirm(null);
        }}
        maxLength={LIMITS.description}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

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
        <Pressable style={styles.button} onPress={check}>
          <Text style={styles.buttonText}>Συνέχεια</Text>
        </Pressable>
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const option = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  backgroundColor: 'white',
  borderRadius: 10,
  padding: 14,
  marginBottom: 8,
  borderWidth: 2,
  borderColor: '#e0e0e0',
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  info: { backgroundColor: '#e3f2fd', color: '#0d47a1', padding: 12, borderRadius: 8, fontSize: 14 },
  label: { fontSize: 14, color: '#444', marginBottom: 4, marginTop: 12 },
  option,
  optionSelected: { ...option, borderColor: '#0d47a1', backgroundColor: '#e3f2fd' },
  optionName: { flex: 1, fontSize: 15 },
  optionPrice: { fontSize: 16, fontWeight: 'bold' },
  input: { backgroundColor: 'white', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#ddd' },
  amountInput: { fontSize: 24, fontWeight: 'bold' },
  error: { color: '#c62828', marginTop: 12 },
  button: { backgroundColor: '#0d47a1', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
