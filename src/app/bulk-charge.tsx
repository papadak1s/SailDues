import * as Crypto from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import PasswordConfirm from '@/components/PasswordConfirm';
import PlanPicker, { CUSTOM_CHARGE } from '@/components/PlanPicker';
import Banner from '@/components/ui/Banner';
import { SectionTitle } from '@/components/ui/bits';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import DateField from '@/components/ui/DateField';
import QueryState from '@/components/ui/QueryState';
import Screen from '@/components/ui/Screen';
import TextField from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { bulkCharge, countActiveMembers, findBulkWithDescription, listPlans } from '@/db/queries';
import type { Plan } from '@/db/types';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { useAuth } from '@/lib/auth';
import { checkCharge, yearOf, type CheckedCharge } from '@/lib/charge';
import { isoToGR, todayGR } from '@/lib/dates';
import { euro } from '@/lib/format';
import { amountChars, LIMITS } from '@/lib/validation';
import { spacing, type } from '@/theme';

export default function BulkChargeScreen() {
  const query = useFocusQuery(async (db) => ({
    count: await countActiveMembers(db),
    plans: await listPlans(db),
  }));
  return (
    <QueryState query={query} notFound="">
      {(data) => <BulkForm {...data} />}
    </QueryState>
  );
}

// The description written automatically for a plan, with the year of the chosen date
const autoDescription = (plan: Plan | undefined, date: string) => (plan ? `${plan.name} ${yearOf(date)}` : '');

function BulkForm({ count, plans }: { count: number; plans: Plan[] }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();
  const { admin } = useAuth();

  // Annual fee is the most common bulk charge, so it is pre-selected
  const initialPlan = plans.find((p) => p.months === 12) ?? plans[0];
  const [choice, setChoice] = useState<string>(initialPlan?.id ?? CUSTOM_CHARGE);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayGR());
  const [description, setDescription] = useState(autoDescription(initialPlan, todayGR()));
  const [descriptionEdited, setDescriptionEdited] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<(CheckedCharge & { duplicate: string }) | null>(null);

  const selectedPlan = plans.find((p) => p.id === choice) ?? null;

  // Any change cancels the confirmation box, so what is confirmed is always what is shown
  function changed() {
    setConfirm(null);
    setError('');
  }

  function choose(id: string) {
    setChoice(id);
    setDescription(autoDescription(plans.find((p) => p.id === id), date));
    setDescriptionEdited(false);
    changed();
  }

  function changeDate(v: string) {
    setDate(v);
    // Keep the year in the automatic description in step with the date (e.g. "Ετήσια συνδρομή 2027")
    if (!descriptionEdited && selectedPlan) setDescription(autoDescription(selectedPlan, v));
    changed();
  }

  // Step 1: check the inputs (and warn if the same bulk charge was already made), then ask for the password
  async function check() {
    setError('');
    if (count === 0) {
      setError('Δεν υπάρχουν ενεργά μέλη.');
      return;
    }
    const c = checkCharge({
      plan: selectedPlan,
      amount,
      date,
      description,
      descriptionRequired: true,
      descriptionHint: 'π.χ. «Ετήσια συνδρομή 2027»',
    });
    if (!c.ok) {
      setError(c.error);
      return;
    }
    try {
      const earlier = await findBulkWithDescription(db, c.description ?? '');
      const duplicate = earlier
        ? `\n\nΠΡΟΣΟΧΗ: στις ${isoToGR(earlier.date)} έγινε ήδη μαζική χρέωση «${c.description}» σε ${earlier.n} μέλη. Βεβαιώσου ότι δεν τη χρεώνεις δεύτερη φορά.`
        : '';
      setConfirm({ ...c, duplicate });
    } catch (e) {
      setError(String(e));
    }
  }

  // Step 2: one charge for every active member, all with the same batch id
  async function apply() {
    if (!confirm) return;
    const n = await bulkCharge(db, {
      batchId: Crypto.randomUUID(),
      amountCents: confirm.amountCents,
      date: confirm.isoDate,
      description: confirm.description ?? '',
      createdBy: admin?.id ?? null,
      planId: selectedPlan?.id ?? null,
    });
    toast(`Χρεώθηκαν ${n} μέλη, σύνολο ${euro(n * confirm.amountCents)}`);
    router.dismissTo('/'); // back to the member list
  }

  return (
    <Screen>
      <Banner tone="info">{`Η χρέωση θα περαστεί σε ${count} ${count === 1 ? 'ενεργό μέλος' : 'ενεργά μέλη'}.`}</Banner>

      <PlanPicker plans={plans} value={choice} onChange={choose} customLabel="Άλλο ποσό" />

      <SectionTitle>Στοιχεία</SectionTitle>
      <Card>
        {selectedPlan ? null : (
          <TextField
            label="Ποσό ανά μέλος (€)"
            required
            value={amount}
            onChangeText={(v) => {
              setAmount(amountChars(v));
              changed();
            }}
            keyboardType="decimal-pad"
            placeholder="0,00"
            maxLength={LIMITS.amount}
            inputStyle={{ ...type.title, ...type.amount }}
            containerStyle={{ marginTop: 0 }}
          />
        )}
        <DateField value={date} onChange={changeDate} />
        <TextField
          label="Αιτιολογία"
          required
          value={description}
          onChangeText={(v) => {
            setDescription(v);
            setDescriptionEdited(true);
            changed();
          }}
          maxLength={LIMITS.description}
        />
      </Card>

      {error ? <Banner tone="danger" style={{ marginTop: spacing.lg }}>{error}</Banner> : null}

      {confirm ? (
        <PasswordConfirm
          danger
          title="Επιβεβαίωση μαζικής χρέωσης"
          message={
            `${count} μέλη × ${euro(confirm.amountCents)} = ${euro(count * confirm.amountCents)}\n«${confirm.description}»` +
            confirm.duplicate +
            '\n\nΑν γίνει λάθος, όλη η μαζική χρέωση ακυρώνεται μαζί από οποιαδήποτε κίνησή της.'
          }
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
