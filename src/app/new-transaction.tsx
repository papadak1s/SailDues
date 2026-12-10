import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import PlanPicker, { CUSTOM_CHARGE } from '@/components/PlanPicker';
import Banner from '@/components/ui/Banner';
import { SectionTitle } from '@/components/ui/bits';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import DateField from '@/components/ui/DateField';
import QueryState, { idParam } from '@/components/ui/QueryState';
import Screen from '@/components/ui/Screen';
import TextField from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { addTransaction, getMember, listPlans } from '@/db/queries';
import type { Member, Plan } from '@/db/types';
import { useAction } from '@/hooks/useAction';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { useAuth } from '@/lib/auth';
import { checkCharge } from '@/lib/charge';
import { todayGR } from '@/lib/dates';
import { euro } from '@/lib/format';
import { amountChars, LIMITS } from '@/lib/validation';
import { makeStyles, radius, spacing, type } from '@/theme';

const PAYMENT_SUGGESTIONS = ['Εξόφληση', 'Έναντι οφειλής', 'Προκαταβολή'];
const CUSTOM_SUGGESTIONS = ['Ενοικίαση σκάφους', 'Θέση ελλιμενισμού', 'Μαθήματα ιστιοπλοΐας'];

export default function NewTransactionScreen() {
  const params = useLocalSearchParams<{ memberId: string; type: string }>();
  const memberId = idParam(params.memberId);
  const isCharge = params.type === 'charge';

  // The member must exist and be active; charges also need the plans
  const query = useFocusQuery(async (db) => {
    const member = memberId === null ? null : await getMember(db, memberId);
    if (!member || member.active !== 1) return null;
    return { member, plans: isCharge ? await listPlans(db) : [] };
  }, `${memberId}-${isCharge}`);

  return (
    <QueryState query={query} notFound="Το μέλος δεν βρέθηκε ή είναι ανενεργό">
      {(data) => <TransactionForm {...data} isCharge={isCharge} />}
    </QueryState>
  );
}

function TransactionForm({ member, plans, isCharge }: { member: Member; plans: Plan[]; isCharge: boolean }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();
  const styles = useStyles();
  const { admin } = useAuth();
  const save = useAction();

  // Charges start with the first plan selected
  const [choice, setChoice] = useState<string>(isCharge && plans[0] ? plans[0].id : CUSTOM_CHARGE);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayGR());
  const [description, setDescription] = useState(isCharge && plans[0] ? plans[0].name : '');

  const selectedPlan = plans.find((p) => p.id === choice) ?? null;

  function choose(id: string) {
    save.setError('');
    setChoice(id);
    setDescription(plans.find((p) => p.id === id)?.name ?? '');
  }

  function submit() {
    const c = checkCharge({
      plan: selectedPlan,
      amount,
      date,
      description,
      descriptionRequired: isCharge && !selectedPlan,
      descriptionHint: 'για την έκτακτη χρέωση',
    });
    if (!c.ok) {
      save.setError(c.error);
      return;
    }
    save.run(async () => {
      const { receiptNo } = await addTransaction(db, {
        memberId: member.id,
        type: isCharge ? 'charge' : 'payment',
        amountCents: c.amountCents,
        date: c.isoDate,
        description: c.description,
        createdBy: admin?.id ?? null,
        planId: selectedPlan?.id ?? null,
      });
      toast(isCharge ? `Χρέωση ${euro(c.amountCents)} καταχωρήθηκε` : `Πληρωμή ${euro(c.amountCents)}, απόδειξη #${receiptNo}`);
      router.back();
    });
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: isCharge ? 'Νέα χρέωση' : 'Νέα πληρωμή' }} />
      <Text style={styles.member}>{member.name}</Text>

      {isCharge ? <PlanPicker plans={plans} value={choice} onChange={choose} customLabel="Έκτακτη χρέωση (άλλο ποσό)" /> : null}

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
              <Pressable key={s} style={styles.chip} onPress={() => setDescription(s)} accessibilityRole="button">
                <Text style={styles.chipText}>{s}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </Card>

      {save.error ? <Banner tone="danger" style={styles.error}>{save.error}</Banner> : null}

      <Button
        title={isCharge ? `Καταχώρηση χρέωσης${selectedPlan ? ` ${euro(selectedPlan.price_cents)}` : ''}` : 'Καταχώρηση πληρωμής'}
        icon={isCharge ? 'charge' : 'payment'}
        variant={isCharge ? 'danger' : 'success'}
        onPress={submit}
        loading={save.busy}
        style={styles.button}
      />
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  member: { ...type.heading, color: c.text, marginTop: spacing.sm },
  first: { marginTop: 0 },
  amountInput: { ...type.amount, fontSize: 26 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  chip: { backgroundColor: c.primarySoft, borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: spacing.md },
  chipText: { ...type.caption, color: c.primary, fontWeight: '600' },
  error: { marginTop: spacing.lg },
  button: { marginTop: spacing.xl },
}));
