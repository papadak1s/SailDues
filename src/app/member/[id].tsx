import { Link, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Member, Transaction, euro, isoToGR } from '../../db/database';

// A transaction plus the username of the admin who entered it
type TransactionRow = Transaction & { created_by_name: string | null };

export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [member, setMember] = useState<Member | null>(null);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);

  // Reload every time we come back to this screen (e.g. after a new payment)
  useFocusEffect(
    useCallback(() => {
      (async () => {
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
      })();
    }, [db, id])
  );

  if (!member) {
    return <Text style={styles.empty}>Φόρτωση...</Text>;
  }

  const balance = transactions.reduce(
    (sum, t) => sum + (t.type === 'charge' ? t.amount : -t.amount),
    0
  );
  const color = balance > 0 ? '#c62828' : balance < 0 ? '#2e7d32' : '#757575';
  const label = balance > 0 ? 'Χρωστάει' : balance < 0 ? 'Πίστωση' : 'Εξοφλημένο';

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: member.name }} />

      <View style={styles.card}>
        <Text style={styles.name}>{member.name}</Text>
        {member.member_no ? <Text style={styles.sub}>Α.Μ. {member.member_no}</Text> : null}
        {member.phone ? <Text style={styles.sub}>Τηλ. {member.phone}</Text> : null}
        {member.email ? <Text style={styles.sub}>{member.email}</Text> : null}

        <View style={styles.balanceBox}>
          <Text style={[styles.balance, { color }]}>{euro(Math.abs(balance))}</Text>
          <Text style={[styles.balanceLabel, { color }]}>{label}</Text>
        </View>
      </View>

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

      <Text style={styles.sectionTitle}>Ιστορικό κινήσεων</Text>

      <FlatList
        data={transactions}
        keyExtractor={(t) => String(t.id)}
        ListEmptyComponent={<Text style={styles.empty}>Καμία κίνηση ακόμα.</Text>}
        renderItem={({ item }) => {
          const isCharge = item.type === 'charge';

          const content = (
            <>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>
                  {item.description || (isCharge ? 'Χρέωση' : 'Πληρωμή')}
                </Text>
                <Text style={styles.sub}>
                  {isoToGR(item.date)}
                  {item.receipt_no ? `  ·  🧾 Απόδειξη #${item.receipt_no}` : ''}
                  {item.created_by_name ? `  ·  👤 ${item.created_by_name}` : ''}
                </Text>
              </View>
              <Text style={isCharge ? styles.amountCharge : styles.amountPayment}>
                {isCharge ? '+' : '−'} {euro(item.amount)}
              </Text>
            </>
          );

          // Charges: plain row. Payments: tap to open the receipt.
          if (isCharge) {
            return <View style={styles.row}>{content}</View>;
          }
          return (
            <Link href={{ pathname: '/receipt/[id]', params: { id: String(item.id) } }} asChild>
              <Pressable style={styles.row}>
                {content}
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            </Link>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  card: { backgroundColor: 'white', borderRadius: 12, padding: 16, marginBottom: 12 },
  name: { fontSize: 20, fontWeight: 'bold' },
  sub: { fontSize: 13, color: '#777', marginTop: 2 },
  balanceBox: { alignItems: 'center', marginTop: 16 },
  balance: { fontSize: 32, fontWeight: 'bold' },
  balanceLabel: { fontSize: 14, fontWeight: '600' },
  buttons: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  chargeButton: { flex: 1, borderRadius: 10, padding: 14, alignItems: 'center', backgroundColor: '#c62828' },
  paymentButton: { flex: 1, borderRadius: 10, padding: 14, alignItems: 'center', backgroundColor: '#2e7d32' },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 8, color: '#444' },
  row: { flexDirection: 'row', backgroundColor: 'white', borderRadius: 8, padding: 12, marginBottom: 6, alignItems: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '500' },
  amountCharge: { fontSize: 16, fontWeight: 'bold', marginLeft: 8, color: '#c62828' },
  amountPayment: { fontSize: 16, fontWeight: 'bold', marginLeft: 8, color: '#2e7d32' },
  chevron: { fontSize: 24, color: '#bbb', marginLeft: 8 },
  empty: { textAlign: 'center', color: '#777', marginTop: 24 },
});