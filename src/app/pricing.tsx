import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { euro, Plan } from '../db/database';
import { amountChars, amountToInput, LIMITS, parseAmount } from '../lib/validation';

export default function PricingScreen() {
  const db = useSQLiteContext();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>({}); // what is typed in each box
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    db.getAllAsync<Plan>('SELECT * FROM plans ORDER BY sort').then((rows) => {
      setPlans(rows);
      setPrices(Object.fromEntries(rows.map((p) => [p.id, amountToInput(p.price)])));
    });
  }, [db]);

  async function save() {
    setMessage('');
    const newErrors: Record<string, string> = {};
    const values: Record<string, number> = {};
    for (const p of plans) {
      const r = parseAmount(prices[p.id] ?? '');
      if (r.ok) values[p.id] = r.value;
      else newErrors[p.id] = r.error;
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    await db.withTransactionAsync(async () => {
      for (const p of plans) {
        await db.runAsync('UPDATE plans SET price = ? WHERE id = ?', values[p.id], p.id);
      }
    });
    setPlans(plans.map((p) => ({ ...p, price: values[p.id] })));
    setMessage('Οι τιμές αποθηκεύτηκαν. Ισχύουν για τις νέες χρεώσεις.');
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.help}>
        Οι τιμές των σταθερών πακέτων συνδρομής. Αν αλλάξεις μια τιμή, οι παλιές χρεώσεις μένουν
        όπως ήταν· η νέα τιμή ισχύει από την επόμενη χρέωση.
      </Text>

      {plans.map((p) => {
        const r = parseAmount(prices[p.id] ?? '');
        return (
          <View key={p.id} style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{p.name}</Text>
              <Text style={styles.sub}>
                {p.months === 1 ? '1 μήνας' : `${p.months} μήνες`}
                {r.ok && p.months > 1 ? `  ·  ${euro(r.value / p.months)} / μήνα` : ''}
              </Text>
              {errors[p.id] ? <Text style={styles.error}>{errors[p.id]}</Text> : null}
            </View>
            <TextInput
              style={styles.input}
              value={prices[p.id] ?? ''}
              onChangeText={(v) => {
                setPrices({ ...prices, [p.id]: amountChars(v) });
                setMessage('');
              }}
              keyboardType="decimal-pad"
              maxLength={LIMITS.amount}
            />
            <Text style={styles.euro}>€</Text>
          </View>
        );
      })}

      {message ? <Text style={styles.success}>Επιτυχής: {message}</Text> : null}

      <Pressable style={styles.button} onPress={save}>
        <Text style={styles.buttonText}>Αποθήκευση τιμών</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  help: { fontSize: 13, color: '#666', marginBottom: 12 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 10, padding: 14, marginBottom: 8 },
  name: { fontSize: 16, fontWeight: '600' },
  sub: { fontSize: 12, color: '#777', marginTop: 2 },
  input: {
    width: 100,
    backgroundColor: '#f4f6f8',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  euro: { fontSize: 18, fontWeight: 'bold', marginLeft: 6 },
  error: { color: '#c62828', fontSize: 12, marginTop: 4 },
  success: { color: '#2e7d32', marginTop: 8 },
  button: { backgroundColor: '#0d47a1', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 16, marginBottom: 32 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
