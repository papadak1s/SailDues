import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Text } from 'react-native';
import PasswordConfirm from '../components/PasswordConfirm';
import Banner from '../components/ui/Banner';
import { SectionTitle } from '../components/ui/bits';
import ListRow from '../components/ui/ListRow';
import Screen from '../components/ui/Screen';
import { useToast } from '../components/ui/Toast';
import { grToISO, isoToGR, MEMBERS_WITH_BALANCE_SQL, MemberWithBalance, todayGR } from '../db/database';
import { useAuth } from '../lib/auth';
import { Backup, buildBackup, parseBackup, restoreBackup } from '../lib/backup';
import { pickTextFile, saveFile } from '../lib/files';
import { buildXlsx } from '../lib/xlsx';
import { makeStyles, spacing, type } from '../theme';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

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
  const toast = useToast();
  const styles = useStyles();
  const [error, setError] = useState('');
  const [pending, setPending] = useState<Backup | null>(null); // backup waiting for confirmation

  const today = grToISO(todayGR());

  // Runs an action and shows its result as a toast, or the error in a red box
  async function run(action: () => Promise<string>) {
    setError('');
    try {
      const msg = await action();
      if (msg) toast(msg);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  const exportBackup = () =>
    run(async () => {
      const b = await buildBackup(db);
      await saveFile(`saildues-backup-${today}.json`, JSON.stringify(b, null, 2), 'application/json');
      return `Αντίγραφο: ${b.members.length} μέλη, ${b.transactions.length} κινήσεις`;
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
        `SELECT x.*, m.email FROM (${MEMBERS_WITH_BALANCE_SQL}) x JOIN members m ON m.id = x.id ORDER BY x.name`
      );
      const xlsx = buildXlsx(
        'Μέλη',
        [
          { header: 'Α.Μ.', text: true, width: 10 },
          { header: 'Ονοματεπώνυμο', width: 30 },
          { header: 'Τηλέφωνο', text: true, width: 16 },
          { header: 'Email', width: 30 },
          { header: 'Κατάσταση', width: 12 },
          { header: 'Υπόλοιπο (θετικό = οφειλή)', money: true, width: 26 },
        ],
        rows.map((m) => [m.member_no, m.name, m.phone, m.email, m.active ? 'Ενεργό' : 'Ανενεργό', m.balance])
      );
      await saveFile(`saildues-meli-${today}.xlsx`, xlsx, XLSX_MIME);
      return `Εξήχθησαν ${rows.length} μέλη`;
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
      const xlsx = buildXlsx(
        'Κινήσεις',
        [
          { header: 'Ημερομηνία', width: 12 },
          { header: 'Μέλος', width: 28 },
          { header: 'Α.Μ.', text: true, width: 10 },
          { header: 'Είδος', width: 10 },
          { header: 'Ποσό', money: true, width: 14 },
          { header: 'Αιτιολογία', width: 30 },
          { header: 'Απόδειξη', width: 10 },
          { header: 'Ακυρωμένη', width: 11 },
          { header: 'Καταχώρηση από', width: 18 },
        ],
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
      await saveFile(`saildues-kiniseis-${today}.xlsx`, xlsx, XLSX_MIME);
      return `Εξήχθησαν ${rows.length} κινήσεις`;
    });

  return (
    <Screen>
      <SectionTitle>Αντίγραφο ασφαλείας</SectionTitle>
      <Text style={styles.help}>
        Όλα τα δεδομένα είναι αποθηκευμένα μόνο σε αυτή τη συσκευή. Κάνε τακτικά αντίγραφο και στείλε το στον εαυτό
        σου (email, Drive). Αν χαθεί η συσκευή, τα δεδομένα επανέρχονται από αυτό το αρχείο.
      </Text>
      <ListRow icon="backup" title="Δημιουργία αντιγράφου" subtitle="Αποθήκευση όλων σε αρχείο JSON" onPress={exportBackup} />
      <ListRow icon="restore" title="Επαναφορά από αρχείο" subtitle="Αντικαθιστά τα τωρινά δεδομένα" onPress={pickBackup} />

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

      <SectionTitle>Εξαγωγή σε Excel</SectionTitle>
      <Text style={styles.help}>Αρχεία Excel (.xlsx) με κάθε στοιχείο σε δική του στήλη, π.χ. για τη γενική συνέλευση.</Text>
      <ListRow icon="table" title="Μέλη και υπόλοιπα" subtitle="Ένα μέλος ανά γραμμή" onPress={exportMembers} />
      <ListRow icon="table" title="Όλες οι κινήσεις" subtitle="Χρεώσεις, πληρωμές, ακυρώσεις" onPress={exportTransactions} />

      {error ? <Banner tone="danger" style={{ marginTop: spacing.lg }}>{error}</Banner> : null}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  help: { ...type.caption, color: c.textMuted, marginBottom: spacing.md, lineHeight: 19 },
}));
