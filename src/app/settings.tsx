import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';

export default function SettingsScreen() {
  const { admin, logout } = useAuth();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.userBox}>
        <Text style={styles.userLabel}>Συνδεδεμένος ως</Text>
        <Text style={styles.user}>👤 {admin?.username}</Text>
      </View>

      <Link href="/pricing" asChild>
        <Pressable style={styles.item}>
          <Text style={styles.itemText}>💶 Τιμοκατάλογος</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </Link>

      <Pressable style={styles.logout} onPress={logout}>
        <Text style={styles.logoutText}>Αποσύνδεση</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  userBox: { backgroundColor: '#0d47a1', borderRadius: 12, padding: 16, marginBottom: 16 },
  userLabel: { color: '#bbdefb', fontSize: 13 },
  user: { color: 'white', fontSize: 18, fontWeight: 'bold', marginTop: 2 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 10, padding: 16, marginBottom: 8 },
  itemText: { flex: 1, fontSize: 16 },
  chevron: { fontSize: 24, color: '#bbb' },
  logout: { borderWidth: 2, borderColor: '#c62828', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 24 },
  logoutText: { color: '#c62828', fontSize: 16, fontWeight: 'bold' },
});
