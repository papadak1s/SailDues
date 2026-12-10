import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Screen from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { listPlans, updatePlanPrices } from '@/db/queries';
import type { Plan } from '@/db/types';
import { useAction } from '@/hooks/useAction';
import { centsToInput, euro } from '@/lib/format';
import { amountChars, LIMITS, parseAmount } from '@/lib/validation';
import { makeStyles, radius, spacing, type } from '@/theme';

export default function PricingScreen() {
  const db = useSQLiteContext();
  const toast = useToast();
  const styles = useStyles();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>({}); // what is typed in each box
  const [errors, setErrors] = useState<Record<string, string>>({});
  const action = useAction();

  useEffect(() => {
    listPlans(db)
      .then((rows) => {
        setPlans(rows);
        setPrices(Object.fromEntries(rows.map((p) => [p.id, centsToInput(p.price_cents)])));
      })
      .catch((e) => action.setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db]);

  function save() {
    const newErrors: Record<string, string> = {};
    const values: Record<string, number> = {};
    for (const p of plans) {
      const r = parseAmount(prices[p.id] ?? '');
      if (r.ok) values[p.id] = r.cents;
      else newErrors[p.id] = r.error;
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    action.run(async () => {
      await updatePlanPrices(db, values);
      setPlans(plans.map((p) => ({ ...p, price_cents: values[p.id] })));
      toast('Οι τιμές αποθηκεύτηκαν');
    });
  }

  return (
    <Screen>
      <Banner tone="info">
        Οι τιμές των σταθερών πακέτων συνδρομής. Αν αλλάξεις μια τιμή, οι παλιές χρεώσεις μένουν όπως ήταν· η νέα
        τιμή ισχύει από την επόμενη χρέωση.
      </Banner>

      <View style={styles.list}>
        {plans.map((p) => {
          const r = parseAmount(prices[p.id] ?? '');
          return (
            <Card key={p.id} style={styles.card}>
              <View style={styles.texts}>
                <Text style={styles.name}>{p.name}</Text>
                <Text style={styles.sub}>
                  {p.months === 1 ? '1 μήνας' : `${p.months} μήνες`}
                  {r.ok && p.months > 1 ? `  ·  ${euro(Math.round(r.cents / p.months))} / μήνα` : ''}
                </Text>
                {errors[p.id] ? <Text style={styles.error}>{errors[p.id]}</Text> : null}
              </View>
              <View style={[styles.priceBox, errors[p.id] ? styles.priceBoxError : null]}>
                <TextInput
                  style={styles.input}
                  value={prices[p.id] ?? ''}
                  onChangeText={(v) => setPrices({ ...prices, [p.id]: amountChars(v) })}
                  keyboardType="decimal-pad"
                  maxLength={LIMITS.amount}
                  accessibilityLabel={`Τιμή ${p.name}`}
                />
                <Text style={styles.euro}>€</Text>
              </View>
            </Card>
          );
        })}
      </View>

      {action.error ? <Banner tone="danger" style={{ marginTop: spacing.lg }}>{action.error}</Banner> : null}

      <Button title="Αποθήκευση τιμών" icon="check" onPress={save} loading={action.busy} style={{ marginTop: spacing.lg }} />
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  list: { marginTop: spacing.lg, gap: spacing.sm },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  texts: { flex: 1 },
  name: { ...type.body, fontWeight: '600', color: c.text },
  sub: { ...type.caption, color: c.textMuted, marginTop: 2 },
  error: { ...type.caption, color: c.danger, marginTop: 4 },
  priceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surfaceMuted,
    borderRadius: radius.sm + 2,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
    paddingHorizontal: 10,
  },
  priceBoxError: { borderColor: c.danger },
  input: { ...type.heading, ...type.amount, width: 80, paddingVertical: 10, textAlign: 'right', color: c.text },
  euro: { ...type.heading, color: c.textMuted, marginLeft: 4 },
}));
