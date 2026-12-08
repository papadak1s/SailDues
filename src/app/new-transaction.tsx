import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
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
import { makeStyles, radius, spacing, type } from '../theme';

const CUSTOM = 'custom';
const PAYMENT_SUGGESTIONS = ['Εξόφληση', 'Έναντι οφειλής', 'Προκαταβολή'];
const CUSTOM_SUGGESTIONS = ['Ενοικίαση σκάφους', 'Θέση ελλιμενισμού', 'Μαθήματα ιστιοπλοΐας'];

export default function NewTransactionScreen() {
  const { memberId, type: kind } = useLocalSearchParams<{ memberId: string; type: string }>();
  const isCharge = kind === 'charge';
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();
  const styles = useStyles();
  const { admin } = useAuth();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [choice, setChoice] = useState<string>(CUSTOM); // a plan id, or 'custom'
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayGR());
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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

    setBusy(true);
    try {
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
      toast(isCharge ? `Χρέωση ${euro(value)} καταχωρήθηκε` : `Πληρωμή ${euro(value)}, απόδειξη #${receiptNo}`);
      router.back();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: isCharge ? 'Νέα χρέωση' : 'Νέα πληρωμή' }} />

      {isCharge ? (
        <>
          <SectionTitle>Είδος χρέωσης</SectionTitle>
          {plans.map((p) => (
            <OptionRow key={p.id} label={p.name} right={euro(p.price)} selected={choice === p.id} onPress={() => choose(p.id)} />
          ))}
          <OptionRow label="Έκτακτη χρέωση (άλλο ποσό)" selected={choice === CUSTOM} onPress={() => choose(CUSTOM)} />
        </>
      ) : null}

      <SectionTitle>Στοιχεία</SectionTitle>
      <Card>
        {selectedPlan ? null : (
          <TextField
            label="Ποσό (€)"
            required
            value={amount}
            onChangeText={(v) => setAmount(amountChars(v))}
            keyboardType="decimal-pad"
            placeholder="0,00"
            maxLength={LIMITS.amount}
            inputStyle={styles.amountInput}
            containerStyle={styles.first}
          />
        )}

        <View style={selectedPlan ? styles.first : undefined}>
          <DateField value={date} onChange={setDate} />
        </View>

        <TextField
          label="Αιτιολογία"
          required={isCharge && !selectedPlan}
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
      </Card>

      {error ? <Banner tone="danger" style={styles.error}>{error}</Banner> : null}

      <Button
        title={isCharge ? `Καταχώρηση χρέωσης${selectedPlan ? ` ${euro(selectedPlan.price)}` : ''}` : 'Καταχώρηση πληρωμής'}
        icon={isCharge ? 'charge' : 'payment'}
        variant={isCharge ? 'danger' : 'success'}
        onPress={save}
        loading={busy}
        style={styles.button}
      />
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  first: { marginTop: 0 },
  amountInput: { ...type.amount, fontSize: 26 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  chip: { backgroundColor: c.primarySoft, borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: spacing.md },
  chipText: { ...type.caption, color: c.primary, fontWeight: '600' },
  error: { marginTop: spacing.lg },
  button: { marginTop: spacing.xl },
}));
