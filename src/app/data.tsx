import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Text } from 'react-native';
import PasswordConfirm from '@/components/PasswordConfirm';
import Banner from '@/components/ui/Banner';
import { SectionTitle } from '@/components/ui/bits';
import ListRow from '@/components/ui/ListRow';
import Screen from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { getSetting, listMembersWithBalance, listTransactionsForExport, SETTING } from '@/db/queries';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { useAuth } from '@/lib/auth';
import { Backup, buildBackup, markBackupDone, parseBackup, restoreBackup } from '@/lib/backup';
import { daysBetween, isoToGR, todayISO } from '@/lib/dates';
import { pickTextFile, saveFile } from '@/lib/files';
import { buildXlsx } from '@/lib/xlsx';
import { makeStyles, spacing, type } from '@/theme';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Remind the club to make a new backup after this many days
const BACKUP_REMINDER_DAYS = 30;

// Excel shows euros: 1250 cents -> 12.5
const toEuros = (cents: number) => cents / 100;

export default function DataScreen() {
  const db = useSQLiteContext();
  const { logout } = useAuth();
  const toast = useToast();
  const styles = useStyles();
  const [error, setError] = useState('');
  const [pending, setPending] = useState<Backup | null>(null); // backup waiting for confirmation

  const today = todayISO();
  const lastBackup = useFocusQuery((d) => getSetting(d, SETTING.lastBackupAt));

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
      await markBackupDone(db);
      await lastBackup.reload();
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
      const rows = await listMembersWithBalance(db);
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
        rows.map((m) => [m.member_no, m.name, m.phone, m.email, m.active ? 'Ενεργό' : 'Ανενεργό', toEuros(m.balance_cents)])
      );
      await saveFile(`saildues-meli-${today}.xlsx`, xlsx, XLSX_MIME);
      return `Εξήχθησαν ${rows.length} μέλη`;
    });

  const exportTransactions = () =>
    run(async () => {
      const rows = await listTransactionsForExport(db);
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
          toEuros(t.amount_cents),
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
        Όλα τα δεδομένα είναι αποθηκευμένα μόνο σε αυτή τη συσκευή (στον browser, αν χρησιμοποιείς την ιστοσελίδα).
        Κάνε τακτικά αντίγραφο και φύλαξέ το σε ασφαλές σημείο. Αν χαθεί η συσκευή ή καθαριστούν τα δεδομένα του
        browser, τα δεδομένα επανέρχονται μόνο από αυτό το αρχείο.
      </Text>
      <BackupStatus lastIso={lastBackup.data} />
      <Banner tone="info" style={styles.banner}>
        Το αρχείο περιέχει προσωπικά δεδομένα μελών (ονόματα, τηλέφωνα, email). Μην το κοινοποιείς και μην το αφήνεις
        σε κοινόχρηστους φακέλους.
      </Banner>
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

      {/* The login protects the screens, not the stored data: on a shared computer the data can be read without it */}
      <SectionTitle>Ασφάλεια συσκευής</SectionTitle>
      <Banner tone="warning" title="Μόνο σε δική σου συσκευή">
        Ο κωδικός προστατεύει τις οθόνες της εφαρμογής, όχι τα αποθηκευμένα δεδομένα. Χρησιμοποίησε την εφαρμογή σε
        δική σου συσκευή ή σε δικό σου προφίλ browser, με κλείδωμα οθόνης, και όχι σε κοινόχρηστο υπολογιστή.
      </Banner>
    </Screen>
  );
}

// "Τελευταίο αντίγραφο: πριν από 12 ημέρες", in yellow when it is too old
function BackupStatus({ lastIso }: { lastIso: string | null | undefined }) {
  const styles = useStyles();
  if (lastIso === undefined) return null; // still loading
  if (lastIso === null) {
    return (
      <Banner tone="warning" style={styles.banner}>
        Δεν έχει γίνει ακόμα αντίγραφο ασφαλείας από αυτή τη συσκευή.
      </Banner>
    );
  }
  const days = daysBetween(lastIso);
  const when = days <= 0 ? 'σήμερα' : days === 1 ? 'χθες' : `πριν από ${days} ημέρες`;
  return (
    <Banner tone={days > BACKUP_REMINDER_DAYS ? 'warning' : 'success'} style={styles.banner}>
      {`Τελευταίο αντίγραφο: ${when} (${isoToGR(lastIso.slice(0, 10))}).` +
        (days > BACKUP_REMINDER_DAYS ? ' Καλό είναι να κάνεις νέο.' : '')}
    </Banner>
  );
}

const useStyles = makeStyles((c) => ({
  help: { ...type.caption, color: c.textMuted, marginBottom: spacing.md, lineHeight: 19 },
  banner: { marginBottom: spacing.md },
}));
