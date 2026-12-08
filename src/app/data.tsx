import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import PasswordConfirm from '../components/PasswordConfirm';
import { grToISO, isoToGR, MEMBERS_WITH_BALANCE_SQL, MemberWithBalance, todayGR } from '../db/database';
import { useAuth } from '../lib/auth';
import { Backup, buildBackup, parseBackup, restoreBackup } from '../lib/backup';
import { toCsv } from '../lib/csv';
import { pickTextFile, saveTextFile } from '../lib/files';

type TransactionExportRow = {
  date: string;
  member_name: string;
  member_no: string | null;
  type: 'charge' | 'payment';
  amount: number;
  description: string | null;
  receipt_no: number | null;
  cancelled: number;
  created_by_name: string | null;
};

export default function DataScreen() {
  const db = useSQLiteContext();
  const { logout } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<Backup | null>(null); // backup waiting for confirmation

  const today = grToISO(todayGR());

  // Runs an action and shows its result or error
  async function run(action: () => Promise<string>) {
    setMessage('');
    setError('');
    try {
      setMessage(await action());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  const exportBackup = () =>
    run(async () => {
      const b = await buildBackup(db);
      await saveTextFile(`saildues-backup-${today}.json`, JSON.stringify(b, null, 2), 'application/json');
      return `Το αντίγραφο δημιουργήθηκε: ${b.members.length} μέλη, ${b.transactions.length} κινήσεις.`;
    });

  const pickBackup = () =>
    run(async () => {
      const text = await pickTextFile();
      if (text === null) return '';
      setPending(parseBackup(text));
      return '';
    });

  async function confirmRestore() {
    if (!pending) return;
    await restoreBackup(db, pending);
    setPending(null);
    // The account may have changed with the backup, so log in again
    logout();
  }

  const exportMembers = () =>
    run(async () => {
      const rows = await db.getAllAsync<MemberWithBalance & { email: string | null }>(
        `SELECT x.*, m.email FROM (${MEMBERS_WITH_BALANCE_SQL}) x JOIN members m ON m.id = x.id`
      );
      const csv = toCsv(
        ['Α.Μ.', 'Ονοματεπώνυμο', 'Τηλέφωνο', 'Email', 'Κατάσταση', 'Υπόλοιπο (€)'],
        rows.map((m) => [m.member_no, m.name, m.phone, m.email, m.active ? 'Ενεργό' : 'Ανενεργό', m.balance])
      );
      await saveTextFile(`saildues-meli-${today}.csv`, csv, 'text/csv');
      return `Εξήχθησαν ${rows.length} μέλη.`;
    });

  const exportTransactions = () =>
    run(async () => {
      const rows = await db.getAllAsync<TransactionExportRow>(
        `SELECT t.date, m.name AS member_name, m.member_no, t.type, t.amount, t.description,
                t.receipt_no, t.cancelled, a.username AS created_by_name
           FROM transactions t
           JOIN members m ON m.id = t.member_id
           LEFT JOIN admins a ON a.id = t.created_by
          ORDER BY t.date, t.id`
      );
      const csv = toCsv(
        ['Ημερομηνία', 'Μέλος', 'Α.Μ.', 'Είδος', 'Ποσό (€)', 'Αιτιολογία', 'Απόδειξη', 'Ακυρωμένη', 'Καταχώρηση από'],
        rows.map((t) => [
          isoToGR(t.date),
          t.member_name,
          t.member_no,
          t.type === 'charge' ? 'Χρέωση' : 'Πληρωμή',
          t.amount,
          t.description,
          t.receipt_no,
          t.cancelled ? 'Ναι' : '',
          t.created_by_name,
        ])
      );
      await saveTextFile(`saildues-kiniseis-${today}.csv`, csv, 'text/csv');
      return `Εξήχθησαν ${rows.length} κινήσεις.`;
    });

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.section}>Αντίγραφο ασφαλείας</Text>
      <Text style={styles.help}>
        Όλα τα δεδομένα είναι αποθηκευμένα μόνο σε αυτή τη συσκευή. Κάνε τακτικά αντίγραφο και στείλε το
        στον εαυτό σου (email, Drive). Αν χαθεί η συσκευή, τα δεδομένα επανέρχονται από αυτό το αρχείο.
      </Text>
      <Pressable style={styles.button} onPress={exportBackup}>
        <Text style={styles.buttonText}>Δημιουργία αντιγράφου</Text>
      </Pressable>
      <Pressable style={styles.buttonOutline} onPress={pickBackup}>
        <Text style={styles.buttonOutlineText}>Επαναφορά από αρχείο</Text>
      </Pressable>

      {pending ? (
        <PasswordConfirm
          danger
          title="Επαναφορά αντιγράφου"
          message={`Το αντίγραφο είναι από ${isoToGR(pending.created.slice(0, 10))} και έχει ${pending.members.length} μέλη και ${pending.transactions.length} κινήσεις.\n\nΘα ΑΝΤΙΚΑΤΑΣΤΗΣΕΙ όλα τα τωρινά δεδομένα και ο κωδικός θα γίνει αυτός που ίσχυε στο αντίγραφο. Μετά την επαναφορά θα χρειαστεί να συνδεθείς ξανά.`}
          confirmLabel="Επαναφορά"
          onConfirm={confirmRestore}
          onCancel={() => setPending(null)}
        />
      ) : null}

      <Text style={styles.section}>Εξαγωγή σε Excel</Text>
      <Text style={styles.help}>Αρχεία CSV που ανοίγουν στο Excel, π.χ. για τη γενική συνέλευση.</Text>
      <Pressable style={styles.buttonOutline} onPress={exportMembers}>
        <Text style={styles.buttonOutlineText}>Μέλη και υπόλοιπα</Text>
      </Pressable>
      <Pressable style={styles.buttonOutline} onPress={exportTransactions}>
        <Text style={styles.buttonOutlineText}>Όλες οι κινήσεις</Text>
      </Pressable>

      {message ? <Text style={styles.success}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  section: { fontSize: 16, fontWeight: 'bold', color: '#333', marginTop: 16, marginBottom: 6 },
  help: { fontSize: 13, color: '#666', marginBottom: 10 },
  button: { backgroundColor: '#0d47a1', borderRadius: 10, padding: 16, alignItems: 'center', marginBottom: 10 },
  buttonText: { color: 'white', fontSize: 15, fontWeight: 'bold' },
  buttonOutline: { borderWidth: 2, borderColor: '#0d47a1', borderRadius: 10, padding: 14, alignItems: 'center', marginBottom: 10 },
  buttonOutlineText: { color: '#0d47a1', fontSize: 15, fontWeight: 'bold' },
  success: { color: '#2e7d32', marginTop: 16, fontSize: 14 },
  error: { color: '#c62828', marginTop: 16, fontSize: 14, marginBottom: 32 },
});
