import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

export default function NewMemberScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [name, setName] = useState('');
  const [memberNo, setMemberNo] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  async function save() {
    if (!name.trim()) {
      setError('Το ονοματεπώνυμο είναι υποχρεωτικό.');
      return;
    }
    await db.runAsync(
      'INSERT INTO members (name, member_no, phone, email) VALUES (?, ?, ?, ?)',
      name.trim(),
      memberNo.trim() || null,
      phone.trim() || null,
      email.trim() || null
    );
    router.back(); // return to the list
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.label}>Ονοματεπώνυμο *</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} />

      <Text style={styles.label}>Αριθμός μητρώου</Text>
      <TextInput style={styles.input} value={memberNo} onChangeText={setMemberNo} />

      <Text style={styles.label}>Τηλέφωνο</Text>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

      <Text style={styles.label}>Email</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable style={styles.button} onPress={save}>
        <Text style={styles.buttonText}>Αποθήκευση</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  label: { fontSize: 14, color: '#444', marginBottom: 4, marginTop: 12 },
  input: { backgroundColor: 'white', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#ddd' },
  error: { color: '#c62828', marginTop: 12 },
  button: { backgroundColor: '#0d47a1', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});