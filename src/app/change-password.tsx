import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { useAuth } from '../lib/auth';
import { LIMITS, validateNewPassword } from '../lib/validation';

export default function ChangePasswordScreen() {
  const { changePassword } = useAuth();
  const router = useRouter();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    setError('');
    if (!current) {
      setError('Γράψε τον τωρινό κωδικό.');
      return;
    }
    const err = validateNewPassword(next);
    if (err) {
      setError(err);
      return;
    }
    if (next !== confirm) {
      setError('Ο νέος κωδικός και η επιβεβαίωση δεν είναι ίδια.');
      return;
    }
    if (next === current) {
      setError('Ο νέος κωδικός πρέπει να είναι διαφορετικός από τον τωρινό.');
      return;
    }
    setBusy(true);
    const ok = await changePassword(current, next);
    setBusy(false);
    if (!ok) {
      setError('Ο τωρινός κωδικός είναι λάθος.');
      setCurrent('');
      return;
    }
    router.back();
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.help}>
        Από εδώ και πέρα θα συνδέεσαι με τον νέο κωδικό. Κράτα τον κάπου ασφαλές: αν τον ξεχάσεις, δεν
        υπάρχει τρόπος επαναφοράς από την εφαρμογή.
      </Text>

      <Text style={styles.label}>Τωρινός κωδικός *</Text>
      <TextInput style={styles.input} value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" maxLength={LIMITS.password} />

      <Text style={styles.label}>Νέος κωδικός *</Text>
      <TextInput style={styles.input} value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" maxLength={LIMITS.password} />
      <Text style={styles.hint}>Τουλάχιστον 8 χαρακτήρες, με γράμμα και αριθμό.</Text>

      <Text style={styles.label}>Επιβεβαίωση νέου κωδικού *</Text>
      <TextInput
        style={styles.input}
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoCapitalize="none"
        maxLength={LIMITS.password}
        onSubmitEditing={save}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable style={styles.button} onPress={save} disabled={busy}>
        <Text style={styles.buttonText}>{busy ? 'Περίμενε...' : 'Αλλαγή κωδικού'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  help: { fontSize: 13, color: '#666', marginBottom: 4 },
  label: { fontSize: 14, color: '#444', marginBottom: 4, marginTop: 12 },
  input: { backgroundColor: 'white', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#ddd' },
  hint: { fontSize: 12, color: '#888', marginTop: 4 },
  error: { color: '#c62828', marginTop: 12 },
  button: { backgroundColor: '#0d47a1', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24, marginBottom: 32 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
