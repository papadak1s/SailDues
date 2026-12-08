import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { grToISO, todayGR } from '../db/database';

const CHARGE_SUGGESTIONS = [
  'Ετήσια συνδρομή',
  'Μηνιαία συνδρομή',
  'Ενοικίαση σκάφους',
  'Θέση ελλιμενισμού',
  'Μαθήματα ιστιοπλοΐας',
];
const PAYMENT_SUGGESTIONS = ['Εξόφληση', 'Έναντι οφειλής', 'Προκαταβολή'];

export default function NewTransactionScreen() {
  const { memberId, type } = useLocalSearchParams<{ memberId: string; type: string }>();
  const isCharge = type === 'charge';
  const db = useSQLiteContext();
  const router = useRouter();

  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayGR());
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  async function save() {
    // Accept both "12,50" and "12.50"
    const normalized = amount.includes(',')
      ? amount.replace(/\./g, '').replace(',', '.')
      : amount;
    const value = parseFloat(normalized);
    if (isNaN(value) || value <= 0) {
      setError('Δώσε ένα σωστό ποσό, π.χ. 50 ή 12,50.');
      return;
    }
    const isoDate = grToISO(date);
    if (!isoDate) {
      setError('Η ημερομηνία πρέπει να είναι της μορφής ΗΗ/ΜΜ/ΕΕΕΕ, π.χ. 08/12/2026.');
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
      'INSERT INTO transactions (member_id, type, amount, date, description, receipt_no) VALUES (?, ?, ?, ?, ?, ?)',
      Number(memberId),
      isCharge ? 'charge' : 'payment',
      Math.round(value * 100) / 100,
      isoDate,
      description.trim() || null,
      receiptNo
    );
    router.back();
  }

  const suggestions = isCharge ? CHARGE_SUGGESTIONS : PAYMENT_SUGGESTIONS;
  const mainColor = isCharge ? '#c62828' : '#2e7d32';

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: isCharge ? 'Νέα χρέωση' : 'Νέα πληρωμή' }} />

      <Text style={styles.label}>Ποσό (€) *</Text>
      <TextInput
        style={[styles.input, styles.amountInput]}
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="0,00"
      />

      <Text style={styles.label}>Ημερομηνία (ΗΗ/ΜΜ/ΕΕΕΕ)</Text>
      <TextInput style={styles.input} value={date} onChangeText={setDate} />

      <Text style={styles.label}>Αιτιολογία</Text>
      <TextInput style={styles.input} value={description} onChangeText={setDescription} />

      <View style={styles.chips}>
        {suggestions.map((s) => (
          <Pressable key={s} style={styles.chip} onPress={() => setDescription(s)}>
            <Text style={styles.chipText}>{s}</Text>
          </Pressable>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable style={[styles.button, { backgroundColor: mainColor }]} onPress={save}>
        <Text style={styles.buttonText}>
          {isCharge ? 'Καταχώρηση χρέωσης' : 'Καταχώρηση πληρωμής'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  label: { fontSize: 14, color: '#444', marginBottom: 4, marginTop: 12 },
  input: { backgroundColor: 'white', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#ddd' },
  amountInput: { fontSize: 24, fontWeight: 'bold' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { backgroundColor: '#e3f2fd', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12 },
  chipText: { color: '#0d47a1', fontSize: 13 },
  error: { color: '#c62828', marginTop: 12 },
  button: { borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});