import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { euro, grToISO, Plan, todayGR } from '../db/database';
import { useAuth } from '../lib/auth';
import { amountChars, LIMITS, parseAmount } from '../lib/validation';

const CUSTOM = 'custom';
const PAYMENT_SUGGESTIONS = ['Εξόφληση', 'Έναντι οφειλής', 'Προκαταβολή'];
const CUSTOM_SUGGESTIONS = ['Ενοικίαση σκάφους', 'Θέση ελλιμενισμού', 'Μαθήματα ιστιοπλοΐας'];

export default function NewTransactionScreen() {
  const { memberId, type } = useLocalSearchParams<{ memberId: string; type: string }>();
  const isCharge = type === 'charge';
  const db = useSQLiteContext();
  const router = useRouter();
  const { admin } = useAuth();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [choice, setChoice] = useState<string>(CUSTOM); // a plan id, or 'custom'
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayGR());
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  // Charges: load the subscription plans and pre-select the first one
  useEffect(() => {
    if (!isCharge) return;
    db.getAllAsync<Plan>('SELECT * FROM plans ORDER BY sort').then((rows) => {
      setPlans(rows);
      if (rows.length > 0) {
        setChoice(rows[0].id);
        setDescription(rows[0].name);
      }
    });
  }, [db, isCharge]);

  const selectedPlan = plans.find((p) => p.id === choice) ?? null;

  function choose(id: string) {
    setChoice(id);
    setError('');
    const plan = plans.find((p) => p.id === id);
    setDescription(plan ? plan.name : '');
  }

  async function save() {
    setError('');

    // Amount: from the plan, or what was typed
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
      setError('Μη έγκυρη ημερομηνία. Γράψε τη με τη μορφή ΗΗ/ΜΜ/ΕΕΕΕ, π.χ. 08/12/2026.');
      return;
    }
    if (isCharge && !selectedPlan && !description.trim()) {
      setError('Γράψε αιτιολογία για την έκτακτη χρέωση.');
      return;
    }

    // Payments get the next receipt number
    let receiptNo: number | null = null;
    if (!isCharge) {
      const row = await db.getFirstAsync<{ next: number }>(
        'SELECT COALESCE(MAX(receipt_no), 0) + 1 AS next FROM transactions'
      );
      receiptNo = row?.next ?? 1;
    }

    await db.runAsync(
      `INSERT INTO transactions (member_id, type, amount, date, description, receipt_no, created_by, plan_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      Number(memberId),
      isCharge ? 'charge' : 'payment',
      value,
      isoDate,
      description.trim() || null,
      receiptNo,
      admin?.id ?? null,
      selectedPlan?.id ?? null
    );
    router.back();
  }

  const mainColor = isCharge ? '#c62828' : '#2e7d32';

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: isCharge ? 'Νέα χρέωση' : 'Νέα πληρωμή' }} />

      {isCharge ? (
        <>
          <Text style={styles.label}>Είδος χρέωσης</Text>
          {plans.map((p) => (
            <Pressable
              key={p.id}
              style={choice === p.id ? styles.optionSelected : styles.option}
              onPress={() => choose(p.id)}
            >
              <Text style={styles.radio}>{choice === p.id ? '◉' : '○'}</Text>
              <Text style={styles.optionName}>{p.name}</Text>
              <Text style={styles.optionPrice}>{euro(p.price)}</Text>
            </Pressable>
          ))}
          <Pressable
            style={choice === CUSTOM ? styles.optionSelected : styles.option}
            onPress={() => choose(CUSTOM)}
          >
            <Text style={styles.radio}>{choice === CUSTOM ? '◉' : '○'}</Text>
            <Text style={styles.optionName}>Έκτακτη χρέωση (άλλο ποσό)</Text>
          </Pressable>
        </>
      ) : null}

      {selectedPlan ? null : (
        <>
          <Text style={styles.label}>Ποσό (€) *</Text>
          <TextInput
            style={[styles.input, styles.amountInput]}
            value={amount}
            onChangeText={(v) => setAmount(amountChars(v))}
            keyboardType="decimal-pad"
            placeholder="0,00"
            maxLength={LIMITS.amount}
          />
        </>
      )}

      <Text style={styles.label}>Ημερομηνία (ΗΗ/ΜΜ/ΕΕΕΕ)</Text>
      <TextInput style={styles.input} value={date} onChangeText={setDate} maxLength={10} />

      <Text style={styles.label}>Αιτιολογία{isCharge && !selectedPlan ? ' *' : ''}</Text>
      <TextInput
        style={styles.input}
        value={description}
        onChangeText={setDescription}
        maxLength={LIMITS.description}
      />

      {selectedPlan ? null : (
        <View style={styles.chips}>
          {(isCharge ? CUSTOM_SUGGESTIONS : PAYMENT_SUGGESTIONS).map((s) => (
            <Pressable key={s} style={styles.chip} onPress={() => setDescription(s)}>
              <Text style={styles.chipText}>{s}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable style={[styles.button, { backgroundColor: mainColor }]} onPress={save}>
        <Text style={styles.buttonText}>
          {isCharge
            ? `Καταχώρηση χρέωσης${selectedPlan ? ` ${euro(selectedPlan.price)}` : ''}`
            : 'Καταχώρηση πληρωμής'}
        </Text>
      </Pressable>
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
  label: { fontSize: 14, color: '#444', marginBottom: 4, marginTop: 12 },
  option,
  optionSelected: { ...option, borderColor: '#0d47a1', backgroundColor: '#e3f2fd' },
  radio: { fontSize: 18, color: '#0d47a1', marginRight: 10 },
  optionName: { flex: 1, fontSize: 15 },
  optionPrice: { fontSize: 16, fontWeight: 'bold' },
  input: { backgroundColor: 'white', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#ddd' },
  amountInput: { fontSize: 24, fontWeight: 'bold' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { backgroundColor: '#e3f2fd', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12 },
  chipText: { color: '#0d47a1', fontSize: 13 },
  error: { color: '#c62828', marginTop: 12 },
  button: { borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24, marginBottom: 32 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
