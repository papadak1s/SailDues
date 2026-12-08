import { Link, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import PasswordConfirm from '../../components/PasswordConfirm';
import { CLUB } from '../../config/club';
import { Member, Transaction, euro, isoToGR } from '../../db/database';

// A transaction plus the username of the admin who entered it
type TransactionRow = Transaction & { created_by_name: string | null };

export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [member, setMember] = useState<Member | null>(null);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [confirming, setConfirming] = useState(false); // deactivate / reactivate box

  const load = useCallback(async () => {
    setMember(await db.getFirstAsync<Member>('SELECT * FROM members WHERE id = ?', Number(id)));
    setTransactions(
      await db.getAllAsync<TransactionRow>(
        `SELECT t.*, a.username AS created_by_name
           FROM transactions t
           LEFT JOIN admins a ON a.id = t.created_by
          WHERE t.member_id = ?
          ORDER BY t.date DESC, t.id DESC`,
        Number(id)
      )
    );
  }, [db, id]);

  // Reload every time we come back to this screen (e.g. after a new payment)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!member) {
    return <Text style={styles.empty}>Φόρτωση...</Text>;
  }

  // Cancelled transactions don't count
  const balance = transactions.reduce(
    (sum, t) => (t.cancelled ? sum : sum + (t.type === 'charge' ? t.amount : -t.amount)),
    0
  );
  const color = balance > 0 ? '#c62828' : balance < 0 ? '#2e7d32' : '#757575';
  const label = balance > 0 ? 'Χρωστάει' : balance < 0 ? 'Πίστωση' : 'Εξοφλημένο';
  const active = member.active === 1;

  function sms() {
    if (!member?.phone) return;
    const text =
      balance > 0
        ? `Καλησπέρα, σας υπενθυμίζουμε ότι η οφειλή σας προς ${CLUB.name.trim()} είναι ${euro(balance)}. Ευχαριστούμε!`
        : '';
    // iOS separates the body with "&", Android and browsers with "?"
    const sep = Platform.OS === 'ios' ? '&' : '?';
    Linking.openURL(`sms:${member.phone}${text ? `${sep}body=${encodeURIComponent(text)}` : ''}`);
  }

  async function toggleActive() {
    await db.runAsync('UPDATE members SET active = ? WHERE id = ?', active ? 0 : 1, member!.id);
    setConfirming(false);
    await load();
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: member.name,
          headerRight: () => (
            <Link href={{ pathname: '/edit-member/[id]', params: { id: String(member.id) } }} style={styles.headerLink}>
              Επεξεργασία
            </Link>
          ),
        }}
      />

      <FlatList
        data={transactions}
        keyExtractor={(t) => String(t.id)}
        ListHeaderComponent={
          <>
            {!active ? (
              <Text style={styles.inactiveBanner}>Ανενεργό μέλος. Δεν εμφανίζεται στη λίστα και στις μαζικές χρεώσεις.</Text>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.name}>{member.name}</Text>
              {member.member_no ? <Text style={styles.sub}>Α.Μ. {member.member_no}</Text> : null}
              {member.phone ? <Text style={styles.sub}>Τηλ. {member.phone}</Text> : null}
              {member.email ? <Text style={styles.sub}>{member.email}</Text> : null}

              <View style={styles.balanceBox}>
                <Text style={[styles.balance, { color }]}>{euro(Math.abs(balance))}</Text>
                <Text style={[styles.balanceLabel, { color }]}>{label}</Text>
              </View>

              <View style={styles.contactRow}>
                {member.phone ? (
                  <Pressable style={styles.contactButton} onPress={() => Linking.openURL(`tel:${member.phone}`)}>
                    <Text style={styles.contactText}>Κλήση</Text>
                  </Pressable>
                ) : null}
                {member.phone ? (
                  <Pressable style={styles.contactButton} onPress={sms}>
                    <Text style={styles.contactText}>{balance > 0 ? 'SMS υπενθύμιση' : 'SMS'}</Text>
                  </Pressable>
                ) : null}
                {member.email ? (
                  <Pressable style={styles.contactButton} onPress={() => Linking.openURL(`mailto:${member.email}`)}>
                    <Text style={styles.contactText}>Email</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            {active ? (
              <View style={styles.buttons}>
                <Link
                  href={{ pathname: '/new-transaction', params: { memberId: String(member.id), type: 'charge' } }}
                  asChild
                >
                  <Pressable style={styles.chargeButton}>
                    <Text style={styles.buttonText}>+ Χρέωση</Text>
                  </Pressable>
                </Link>
                <Link
                  href={{ pathname: '/new-transaction', params: { memberId: String(member.id), type: 'payment' } }}
                  asChild
                >
                  <Pressable style={styles.paymentButton}>
                    <Text style={styles.buttonText}>+ Πληρωμή</Text>
                  </Pressable>
                </Link>
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>Ιστορικό κινήσεων</Text>
          </>
        }
        ListEmptyComponent={<Text style={styles.empty}>Καμία κίνηση ακόμα.</Text>}
        renderItem={({ item }) => {
          const isCharge = item.type === 'charge';
          const cancelled = item.cancelled === 1;
          return (
            <Link href={{ pathname: '/transaction/[id]', params: { id: String(item.id) } }} asChild>
              <Pressable style={cancelled ? styles.rowCancelled : styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={cancelled ? styles.rowTitleCancelled : styles.rowTitle}>
                    {item.description || (isCharge ? 'Χρέωση' : 'Πληρωμή')}
                  </Text>
                  <Text style={styles.sub}>
                    {isoToGR(item.date)}
                    {item.receipt_no ? `  ·  Απόδειξη #${item.receipt_no}` : ''}
                    {item.created_by_name ? `  ·  από ${item.created_by_name}` : ''}
                  </Text>
                  {cancelled ? <Text style={styles.cancelledLabel}>ΑΚΥΡΩΜΕΝΗ</Text> : null}
                </View>
                <Text
                  style={cancelled ? styles.amountCancelled : isCharge ? styles.amountCharge : styles.amountPayment}
                >
                  {isCharge ? '+' : '−'} {euro(item.amount)}
                </Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            </Link>
          );
        }}
        ListFooterComponent={
          <View style={styles.footer}>
            {confirming ? (
              <PasswordConfirm
                danger={active}
                title={active ? 'Απενεργοποίηση μέλους' : 'Επανενεργοποίηση μέλους'}
                message={
                  active
                    ? `Το μέλος «${member.name}» θα κρυφτεί από τη λίστα και δεν θα παίρνει μαζικές χρεώσεις. Οι κινήσεις και οι αποδείξεις του μένουν. Μπορείς να το επανενεργοποιήσεις όποτε θέλεις.`
                    : `Το μέλος «${member.name}» θα εμφανίζεται ξανά στη λίστα.`
                }
                confirmLabel={active ? 'Απενεργοποίηση' : 'Επανενεργοποίηση'}
                onConfirm={toggleActive}
                onCancel={() => setConfirming(false)}
              />
            ) : (
              <Pressable style={active ? styles.deactivate : styles.reactivate} onPress={() => setConfirming(true)}>
                <Text style={active ? styles.deactivateText : styles.reactivateText}>
                  {active ? 'Απενεργοποίηση μέλους' : 'Επανενεργοποίηση μέλους'}
                </Text>
              </Pressable>
            )}
          </View>
        }
      />
    </View>
  );
}

const row = {
  flexDirection: 'row' as const,
  backgroundColor: 'white',
  borderRadius: 8,
  padding: 12,
  marginBottom: 6,
  alignItems: 'center' as const,
};
const amount = { fontSize: 16, fontWeight: 'bold' as const, marginLeft: 8 };
const outlineButton = { borderWidth: 2, borderRadius: 10, padding: 14, alignItems: 'center' as const };

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', paddingHorizontal: 16 },
  headerLink: { fontSize: 15, color: '#0d47a1', paddingHorizontal: 12 },
  inactiveBanner: { backgroundColor: '#eeeeee', color: '#555', padding: 12, borderRadius: 8, marginTop: 16, fontSize: 13 },
  card: { backgroundColor: 'white', borderRadius: 12, padding: 16, marginTop: 16, marginBottom: 12 },
  name: { fontSize: 20, fontWeight: 'bold' },
  sub: { fontSize: 13, color: '#777', marginTop: 2 },
  balanceBox: { alignItems: 'center', marginTop: 16 },
  balance: { fontSize: 32, fontWeight: 'bold' },
  balanceLabel: { fontSize: 14, fontWeight: '600' },
  contactRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  contactButton: { flex: 1, borderWidth: 1, borderColor: '#0d47a1', borderRadius: 8, paddingVertical: 8, alignItems: 'center' },
  contactText: { color: '#0d47a1', fontSize: 13, fontWeight: '600' },
  buttons: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  chargeButton: { flex: 1, borderRadius: 10, padding: 14, alignItems: 'center', backgroundColor: '#c62828' },
  paymentButton: { flex: 1, borderRadius: 10, padding: 14, alignItems: 'center', backgroundColor: '#2e7d32' },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 8, color: '#444' },
  row,
  rowCancelled: { ...row, backgroundColor: '#f0f0f0' },
  rowTitle: { fontSize: 15, fontWeight: '500' },
  rowTitleCancelled: { fontSize: 15, fontWeight: '500', color: '#999', textDecorationLine: 'line-through' },
  cancelledLabel: { fontSize: 11, fontWeight: 'bold', color: '#c62828', marginTop: 2 },
  amountCharge: { ...amount, color: '#c62828' },
  amountPayment: { ...amount, color: '#2e7d32' },
  amountCancelled: { ...amount, color: '#aaa', textDecorationLine: 'line-through' },
  chevron: { fontSize: 24, color: '#bbb', marginLeft: 8 },
  empty: { textAlign: 'center', color: '#777', marginTop: 24 },
  footer: { marginTop: 16, marginBottom: 32 },
  deactivate: { ...outlineButton, borderColor: '#c62828' },
  deactivateText: { color: '#c62828', fontSize: 15, fontWeight: 'bold' },
  reactivate: { ...outlineButton, borderColor: '#2e7d32' },
  reactivateText: { color: '#2e7d32', fontSize: 15, fontWeight: 'bold' },
});
