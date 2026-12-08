import * as Print from 'expo-print';
import { Stack, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CLUB } from '../../config/club';
import { euro, isoToGR, signedAmountSql } from '../../db/database';
import { balanceText, ReceiptData, receiptHtml } from '../../lib/receiptHtml';

export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [data, setData] = useState<ReceiptData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // One query: the payment, the member, and the balance right after this payment
    db.getFirstAsync<ReceiptData>(
      `SELECT t.receipt_no AS receiptNo, t.date AS date, t.amount AS amount,
              t.description AS description, m.name AS memberName, m.member_no AS memberNo,
              t.cancelled AS cancelled,
              (SELECT COALESCE(SUM(${signedAmountSql('x')}), 0)
                 FROM transactions x
                WHERE x.member_id = t.member_id
                  AND (x.date < t.date OR (x.date = t.date AND x.id <= t.id))) AS balanceAfter
         FROM transactions t
         JOIN members m ON m.id = t.member_id
        WHERE t.id = ?`,
      Number(id)
    ).then(setData);
  }, [db, id]);

  async function exportPdf() {
    if (!data) return;
    setError('');
    setBusy(true);
    try {
      const html = receiptHtml(data);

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
      setError('Κάτι πήγε στραβά: ' + String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return <Text style={styles.loading}>Φόρτωση...</Text>;
  }

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: `Απόδειξη #${data.receiptNo}` }} />

      <View style={styles.paper}>
        {data.cancelled ? <Text style={styles.cancelled}>ΑΚΥΡΩΜΕΝΗ</Text> : null}
        <Text style={styles.club}>{CLUB.name}</Text>
        {CLUB.address ? <Text style={styles.clubSub}>{CLUB.address}</Text> : null}

        <Text style={styles.title}>ΑΠΟΔΕΙΞΗ ΕΙΣΠΡΑΞΗΣ</Text>
        <Text style={styles.no}>
          Αρ. {data.receiptNo} · {isoToGR(data.date)}
        </Text>

        <Row label="Ελήφθη από" value={data.memberName} bold />
        {data.memberNo ? <Row label="Αρ. μητρώου" value={data.memberNo} /> : null}
        <Row label="Ποσό" value={euro(data.amount)} big />
        <Row label="Αιτιολογία" value={data.description || 'Πληρωμή'} />
        <Row label="Κατάσταση" value={balanceText(data.balanceAfter)} />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable style={styles.button} onPress={exportPdf} disabled={busy}>
        <Text style={styles.buttonText}>
          {busy ? 'Δημιουργία...' : Platform.OS === 'web' ? 'Εκτύπωση / PDF' : 'PDF / Αποστολή'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function Row({ label, value, bold, big }: { label: string; value: string; bold?: boolean; big?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={big ? styles.rowValueBig : bold ? styles.rowValueBold : styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  loading: { textAlign: 'center', color: '#777', marginTop: 32 },
  paper: { backgroundColor: 'white', borderRadius: 8, padding: 20, borderWidth: 2, borderColor: '#0d47a1' },
  cancelled: {
    color: '#c62828',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    borderWidth: 2,
    borderColor: '#c62828',
    borderRadius: 6,
    paddingVertical: 4,
    marginBottom: 12,
    letterSpacing: 2,
  },
  club: { fontSize: 17, fontWeight: 'bold', color: '#0d47a1', textAlign: 'center' },
  clubSub: { fontSize: 12, color: '#666', textAlign: 'center', marginTop: 2 },
  title: { fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginTop: 18, letterSpacing: 1 },
  no: { fontSize: 13, textAlign: 'center', color: '#555', marginBottom: 14 },
  row: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  rowLabel: { width: 110, color: '#666', fontSize: 14 },
  rowValue: { flex: 1, fontSize: 14 },
  rowValueBold: { flex: 1, fontSize: 14, fontWeight: 'bold' },
  rowValueBig: { flex: 1, fontSize: 20, fontWeight: 'bold' },
  error: { color: '#c62828', marginTop: 12 },
  button: { backgroundColor: '#0d47a1', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 20, marginBottom: 32 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});