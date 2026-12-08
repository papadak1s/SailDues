import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CLUB } from '../config/club';
import { useAuth } from '../lib/auth';
import { LIMITS } from '../lib/validation';

const MAX_ATTEMPTS = 5; // wrong passwords in a row before a pause
const LOCK_SECONDS = 30;

export default function LoginScreen() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);

  async function onLogin() {
    setError('');
    const now = Date.now();
    if (now < lockedUntil) {
      setError(`Πολλές λάθος προσπάθειες. Δοκίμασε ξανά σε ${Math.ceil((lockedUntil - now) / 1000)} δευτερόλεπτα.`);
      return;
    }
    if (!username.trim() || !password) {
      setError('Συμπλήρωσε όνομα χρήστη και κωδικό.');
      return;
    }
    setBusy(true);
    const ok = await login(username, password);
    setBusy(false);
    if (ok) return; // the app switches to the member list by itself

    const attempts = failed + 1;
    setFailed(attempts);
    setPassword('');
    if (attempts >= MAX_ATTEMPTS) {
      setFailed(0);
      setLockedUntil(Date.now() + LOCK_SECONDS * 1000);
      setError(`Πολλές λάθος προσπάθειες. Περίμενε ${LOCK_SECONDS} δευτερόλεπτα.`);
    } else {
      setError(`Λάθος όνομα χρήστη ή κωδικός. (${attempts}/${MAX_ATTEMPTS})`);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.card}>
        <Text style={styles.logo}>⛵</Text>
        <Text style={styles.club}>{CLUB.name}</Text>
        <Text style={styles.title}>Σύνδεση διαχειριστή</Text>

        <Text style={styles.label}>Όνομα χρήστη</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={LIMITS.username}
        />

        <Text style={styles.label}>Κωδικός</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          maxLength={LIMITS.password}
          onSubmitEditing={onLogin}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable style={styles.button} onPress={onLogin} disabled={busy}>
          <Text style={styles.buttonText}>{busy ? 'Περίμενε...' : 'Σύνδεση'}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d47a1', justifyContent: 'center', padding: 16 },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 24, width: '100%', maxWidth: 420, alignSelf: 'center' },
  logo: { fontSize: 44, textAlign: 'center' },
  club: { fontSize: 16, fontWeight: 'bold', color: '#0d47a1', textAlign: 'center', marginTop: 4 },
  title: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginTop: 12, marginBottom: 4 },
  label: { fontSize: 14, color: '#444', marginBottom: 4, marginTop: 12 },
  input: { backgroundColor: '#f4f6f8', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#ddd' },
  error: { color: '#c62828', marginTop: 12 },
  button: { backgroundColor: '#0d47a1', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 20 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
