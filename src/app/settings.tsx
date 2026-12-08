import { Href, Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';

const ITEMS: { href: Href; label: string; hint: string }[] = [
  { href: '/bulk-charge', label: 'Μαζική χρέωση', hint: 'Μία χρέωση σε όλα τα ενεργά μέλη' },
  { href: '/pricing', label: 'Τιμοκατάλογος', hint: 'Τιμές μηνιαίας, τρίμηνης, ετήσιας συνδρομής' },
  { href: '/data', label: 'Δεδομένα', hint: 'Αντίγραφο ασφαλείας, επαναφορά, εξαγωγή σε Excel' },
  { href: '/change-password', label: 'Αλλαγή κωδικού', hint: 'Κωδικός διαχειριστή' },
];

export default function SettingsScreen() {
  const { admin, logout, usesDefaultPassword } = useAuth();
  const [defaultPassword, setDefaultPassword] = useState(false);

  // Check again every time we come back (e.g. after changing the password)
  useFocusEffect(
    useCallback(() => {
      usesDefaultPassword().then(setDefaultPassword);
    }, [usesDefaultPassword])
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.userBox}>
        <Text style={styles.userLabel}>Συνδεδεμένος ως</Text>
        <Text style={styles.user}>{admin?.username}</Text>
      </View>

      {defaultPassword ? (
        <View style={styles.warning}>
          <Text style={styles.warningTitle}>Χρησιμοποιείς τον δοκιμαστικό κωδικό</Text>
          <Text style={styles.warningText}>
            Ο κωδικός αυτός είναι γνωστός σε όσους δοκιμάζουν την εφαρμογή. Πριν τη χρησιμοποιήσει ο
            όμιλος με πραγματικά δεδομένα, άλλαξέ τον από την «Αλλαγή κωδικού».
          </Text>
        </View>
      ) : null}

      {ITEMS.map((item) => (
        <Link key={item.label} href={item.href} asChild>
          <Pressable style={styles.item}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemText}>{item.label}</Text>
              <Text style={styles.itemHint}>{item.hint}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        </Link>
      ))}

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
  warning: { backgroundColor: '#fff3e0', borderRadius: 10, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: '#ffb74d' },
  warningTitle: { fontSize: 15, fontWeight: 'bold', color: '#e65100', marginBottom: 4 },
  warningText: { fontSize: 13, color: '#333' },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 10, padding: 16, marginBottom: 8 },
  itemText: { fontSize: 16 },
  itemHint: { fontSize: 12, color: '#777', marginTop: 2 },
  chevron: { fontSize: 24, color: '#bbb' },
  logout: { borderWidth: 2, borderColor: '#c62828', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 24, marginBottom: 32 },
  logoutText: { color: '#c62828', fontSize: 16, fontWeight: 'bold' },
});
