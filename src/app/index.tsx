import { Link, Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MEMBERS_WITH_BALANCE_SQL, MemberWithBalance, euro } from '../db/database';

export default function MembersScreen() {
  const db = useSQLiteContext();
  const [members, setMembers] = useState<MemberWithBalance[]>([]);
  const [search, setSearch] = useState('');

  // Reload the list every time this screen is shown
  useFocusEffect(
    useCallback(() => {
      db.getAllAsync<MemberWithBalance>(MEMBERS_WITH_BALANCE_SQL).then(setMembers);
    }, [db])
  );

  const filtered = members.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase())
  );
  const totalOwed = members.reduce((sum, m) => sum + (m.balance > 0 ? m.balance : 0), 0);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Link href="/settings" style={styles.headerLink}>
              ⚙️ Ρυθμίσεις
            </Link>
          ),
        }}
      />

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Σύνολο οφειλών</Text>
        <Text style={styles.summaryAmount}>{euro(totalOwed)}</Text>
        <Text style={styles.summaryLabel}>{members.length} μέλη</Text>
      </View>

      <TextInput
        style={styles.search}
        placeholder="Αναζήτηση μέλους..."
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={filtered}
        keyExtractor={(m) => String(m.id)}
        ListEmptyComponent={<Text style={styles.empty}>Δεν υπάρχουν μέλη ακόμα.</Text>}
        renderItem={({ item }) => (
          <Link href={{ pathname: '/member/[id]', params: { id: String(item.id) } }} asChild>
            <Pressable style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                {item.member_no ? <Text style={styles.sub}>Α.Μ. {item.member_no}</Text> : null}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.balance, { color: balanceColor(item.balance) }]}>
                  {euro(Math.abs(item.balance))}
                </Text>
                <Text style={styles.sub}>{balanceLabel(item.balance)}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          </Link>
        )}
      />

      <Link href="/new-member" asChild>
        <Pressable style={styles.addButton}>
          <Text style={styles.addButtonText}>+ Νέο μέλος</Text>
        </Pressable>
      </Link>
    </View>
  );
}

function balanceColor(b: number) {
  if (b > 0) return '#c62828'; // owes: red
  if (b < 0) return '#2e7d32'; // credit: green
  return '#757575';
}

function balanceLabel(b: number) {
  if (b > 0) return 'Χρωστάει';
  if (b < 0) return 'Πίστωση';
  return 'Εξοφλημένο';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  headerLink: { fontSize: 15, color: '#0d47a1', paddingHorizontal: 12 },
  summary: { backgroundColor: '#0d47a1', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 12 },
  summaryLabel: { color: '#bbdefb', fontSize: 14 },
  summaryAmount: { color: 'white', fontSize: 28, fontWeight: 'bold', marginVertical: 4 },
  search: { backgroundColor: 'white', borderRadius: 8, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: '#ddd' },
  row: { flexDirection: 'row', backgroundColor: 'white', borderRadius: 8, padding: 14, marginBottom: 8, alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '600' },
  sub: { fontSize: 12, color: '#777', marginTop: 2 },
  balance: { fontSize: 16, fontWeight: 'bold' },
  chevron: { fontSize: 24, color: '#bbb', marginLeft: 10 },
  empty: { textAlign: 'center', color: '#777', marginTop: 32 },
  addButton: { backgroundColor: '#0d47a1', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 8 },
  addButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});