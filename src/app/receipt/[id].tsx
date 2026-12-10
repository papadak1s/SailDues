import * as Print from 'expo-print';
import { Stack, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import QueryState, { idParam } from '@/components/ui/QueryState';
import Screen from '@/components/ui/Screen';
import { errorMessage } from '@/hooks/useAction';
import { getReceipt, type ReceiptRow } from '@/db/queries';
import { useClub } from '@/hooks/useClub';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { isoToGR } from '@/lib/dates';
import { euro } from '@/lib/format';
import { balanceText, clubLines, PAPER, receiptHtml } from '@/lib/receiptHtml';
import { radius, spacing, type } from '@/theme';

export default function ReceiptScreen() {
  const transactionId = idParam(useLocalSearchParams<{ id: string }>().id);
  // Only payments have receipts
  const query = useFocusQuery(async (db) => {
    const r = transactionId === null ? null : await getReceipt(db, transactionId);
    return r && r.type === 'payment' && r.receiptNo !== null ? r : null;
  }, transactionId ?? -1);
  return (
    <QueryState query={query} notFound="Η απόδειξη δεν βρέθηκε">
      {(data) => <ReceiptView data={data} />}
    </QueryState>
  );
}

function ReceiptView({ data }: { data: ReceiptRow }) {
  const club = useClub();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function exportPdf() {
    if (!data) return;
    setError('');
    setBusy(true);
    try {
      const html = receiptHtml(data, club);

      if (Platform.OS === 'web') {
        // Browser: open the receipt in a new tab and show the print window
        const w = window.open('', '_blank');
        if (!w) {
          setError('Ο browser μπλόκαρε το νέο παράθυρο. Επέτρεψε τα pop-ups για αυτή τη σελίδα.');
          return;
        }
        w.document.write(html);
        w.document.close();
        setTimeout(() => w.print(), 300);
        return;
      }

      // Phone: create a PDF and open the share menu (Viber, email, save...)
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          UTI: 'com.adobe.pdf',
          dialogTitle: `Απόδειξη #${data.receiptNo}`,
        });
      } else {
        await Print.printAsync({ uri });
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: `Απόδειξη #${data.receiptNo}` }} />

      <View style={styles.paper}>
        <View style={styles.topBar} />
        {data.cancelled ? <Text style={styles.cancelled}>ΑΚΥΡΩΜΕΝΗ</Text> : null}
        <Text style={styles.club}>{club.name.trim()}</Text>
        {clubLines(club).map((line) => (
          <Text key={line} style={styles.clubSub}>
            {line}
          </Text>
        ))}

        <Text style={styles.title}>ΑΠΟΔΕΙΞΗ ΕΙΣΠΡΑΞΗΣ</Text>
        <Text style={styles.no}>
          Αρ. {data.receiptNo} · {isoToGR(data.date)}
        </Text>

        <View style={styles.amountBox}>
          <Text style={styles.amountLabel}>Ποσό</Text>
          <Text style={styles.amount}>{euro(data.amountCents)}</Text>
        </View>

        <Row label="Ελήφθη από" value={data.memberName} bold />
        {data.memberNo ? <Row label="Αρ. μητρώου" value={data.memberNo} /> : null}
        <Row label="Αιτιολογία" value={data.description || 'Πληρωμή'} />
        <Row label="Κατάσταση" value={balanceText(data.balanceAfterCents)} />
      </View>

      {error ? <Banner tone="danger" style={{ marginTop: spacing.lg }}>{error}</Banner> : null}

      <Button
        title={Platform.OS === 'web' ? 'Εκτύπωση / PDF' : 'PDF / Αποστολή'}
        icon={Platform.OS === 'web' ? 'print' : 'share'}
        onPress={exportPdf}
        loading={busy}
        style={{ marginTop: spacing.xl }}
      />
    </Screen>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={bold ? styles.rowValueBold : styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: PAPER.bg,
    borderRadius: radius.md,
    padding: spacing.xl,
    paddingTop: spacing.xl + 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: PAPER.line,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 6, backgroundColor: PAPER.accent },
  cancelled: {
    color: PAPER.danger,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    borderWidth: 2,
    borderColor: PAPER.danger,
    borderRadius: radius.sm,
    paddingVertical: 4,
    marginBottom: spacing.md,
    letterSpacing: 3,
  },
  club: { ...type.heading, color: PAPER.accent, textAlign: 'center', fontWeight: '700' },
  clubSub: { ...type.caption, fontSize: 12, color: PAPER.muted, textAlign: 'center', marginTop: 2 },
  title: { ...type.body, fontWeight: '800', color: PAPER.text, textAlign: 'center', marginTop: spacing.xl, letterSpacing: 1.5 },
  no: { ...type.caption, textAlign: 'center', color: PAPER.muted, marginTop: 2, marginBottom: spacing.lg },
  amountBox: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PAPER.line,
  },
  amountLabel: { ...type.caption, color: PAPER.muted },
  amount: { ...type.amount, fontSize: 30, color: PAPER.text },
  row: { flexDirection: 'row', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: PAPER.line },
  rowLabel: { ...type.caption, width: 110, color: PAPER.muted, paddingTop: 1 },
  rowValue: { ...type.body, flex: 1, color: PAPER.text },
  rowValueBold: { ...type.body, flex: 1, color: PAPER.text, fontWeight: '700' },
});
