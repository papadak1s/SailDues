import { Link, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import PasswordConfirm from '../../components/PasswordConfirm';
import { euro, grToISO, isoToGR, todayGR, Transaction } from '../../db/database';

type Row = Transaction & { member_name: string; created_by_name: string | null; plan_name: string | null };

export default function TransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [t, setT] = useState<Row | null>(null);
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    setT(
      await db.getFirstAsync<Row>(
        `SELECT t.*, m.name AS member_name, a.username AS created_by_name, p.name AS plan_name
           FROM transactions t
           JOIN members m ON m.id = t.member_id
           LEFT JOIN admins a ON a.id = t.created_by
           LEFT JOIN plans p ON p.id = t.plan_id
          WHERE t.id = ?`,
        Number(id)
      )
    );
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!t) return <Text style={styles.loading}>Φόρτωση...</Text>;

  const isCharge = t.type === 'charge';
  const cancelled = t.cancelled === 1;

  // Cancel = keep the transaction (and its receipt number) but stop counting it in the balance
  async function cancel(reason: string) {
    await db.runAsync(
      'UPDATE transactions SET cancelled = 1, cancel_reason = ?, cancelled_at = ? WHERE id = ?',
      reason,
      grToISO(todayGR()),
      t!.id
    );
    setConfirming(false);
    await load();
  }

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: isCharge ? 'Χρέωση' : 'Πληρωμή' }} />

      {cancelled ? (
        <View style={styles.cancelledBox}>
          <Text style={styles.cancelledTitle}>ΑΚΥΡΩΜΕΝΗ ΚΙΝΗΣΗ</Text>
          <Text style={styles.cancelledText}>
            Ακυρώθηκε στις {t.cancelled_at ? isoToGR(t.cancelled_at) : '-'}. Λόγος: {t.cancel_reason || '-'}
          </Text>
          <Text style={styles.cancelledText}>Δεν μετράει στο υπόλοιπο του μέλους.</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={isCharge ? styles.amountCharge : styles.amountPayment}>
          {isCharge ? '+' : '−'} {euro(t.amount)}
        </Text>
        <Field label="Μέλος" value={t.member_name} />
        <Field label="Είδος" value={isCharge ? (t.plan_name ? `Χρέωση · ${t.plan_name}` : 'Έκτακτη χρέωση') : 'Πληρωμή'} />
        <Field label="Ημερομηνία" value={isoToGR(t.date)} />
        <Field label="Αιτιολογία" value={t.description || '-'} />
        {t.receipt_no ? <Field label="Απόδειξη" value={`#${t.receipt_no}`} /> : null}
        <Field label="Καταχωρήθηκε από" value={t.created_by_name || '-'} />
      </View>

      {!isCharge ? (
        <Link href={{ pathname: '/receipt/[id]', params: { id: String(t.id) } }} asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>Προβολή απόδειξης</Text>
          </Pressable>
        </Link>
      ) : null}

      {!cancelled ? (
        confirming ? (
          <PasswordConfirm
            danger
            askReason
            title="Ακύρωση κίνησης"
            message={`Η ${isCharge ? 'χρέωση' : 'πληρωμή'} των ${euro(t.amount)} θα σημειωθεί ως ακυρωμένη και δεν θα μετράει στο υπόλοιπο. Δεν σβήνεται, ώστε να μένει το ιστορικό${t.receipt_no ? ' και η αρίθμηση των αποδείξεων' : ''}. Η ακύρωση δεν αναιρείται.`}
            confirmLabel="Ακύρωση κίνησης"
            onConfirm={cancel}
            onCancel={() => setConfirming(false)}
          />
        ) : (
          <Pressable style={styles.cancelButton} onPress={() => setConfirming(true)}>
            <Text style={styles.cancelButtonText}>Ακύρωση κίνησης</Text>
          </Pressable>
        )
      ) : null}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

const amount = { fontSize: 32, fontWeight: 'bold' as const, textAlign: 'center' as const, marginBottom: 12 };

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  loading: { textAlign: 'center', color: '#777', marginTop: 32 },
  cancelledBox: { backgroundColor: '#ffebee', borderRadius: 10, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#ef9a9a' },
  cancelledTitle: { fontSize: 15, fontWeight: 'bold', color: '#c62828', marginBottom: 4 },
  cancelledText: { fontSize: 13, color: '#333' },
  card: { backgroundColor: 'white', borderRadius: 12, padding: 16 },
  amountCharge: { ...amount, color: '#c62828' },
  amountPayment: { ...amount, color: '#2e7d32' },
  field: { flexDirection: 'row', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#eee' },
  fieldLabel: { width: 130, color: '#666', fontSize: 14 },
  fieldValue: { flex: 1, fontSize: 14 },
  button: { backgroundColor: '#0d47a1', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 16 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  cancelButton: { borderWidth: 2, borderColor: '#c62828', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 16 },
  cancelButtonText: { color: '#c62828', fontSize: 15, fontWeight: 'bold' },
});
