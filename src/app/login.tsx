import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import Banner from '../components/ui/Banner';
import { Logo } from '../components/ui/bits';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import { CLUB } from '../config/club';
import { useAuth } from '../lib/auth';
import { LIMITS } from '../lib/validation';
import { makeStyles, radius, spacing, type } from '../theme';

const MAX_ATTEMPTS = 3; // wrong passwords in a row before a pause
const LOCK_SECONDS = 30;

export default function LoginScreen() {
  const { login } = useAuth();
  const styles = useStyles();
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
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Logo size={64} />
          <Text style={styles.club}>{CLUB.name.trim()}</Text>

          <Text style={styles.title}>Σύνδεση διαχειριστή</Text>

          <TextField
            label="Όνομα χρήστη"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            maxLength={LIMITS.username}
          />
          <TextField
            label="Κωδικός"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            maxLength={LIMITS.password}
            onSubmitEditing={onLogin}
          />

          {error ? <Banner tone="danger" style={styles.error}>{error}</Banner> : null}

          <Button title="Σύνδεση" icon="lock" onPress={onLogin} loading={busy} style={styles.button} />
        </View>
        <Text style={styles.footer}>Διαχείριση συνδρομών και αποδείξεων</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((c) => ({
  container: { flex: 1, backgroundColor: c.hero },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg + 4,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  club: { ...type.caption, color: c.textMuted, textAlign: 'center', marginTop: spacing.xs, letterSpacing: 0.4 },
  title: { ...type.heading, color: c.text, textAlign: 'center', marginTop: spacing.xl, marginBottom: spacing.xs },
  error: { marginTop: spacing.lg },
  button: { marginTop: spacing.xl },
  footer: { ...type.caption, color: c.onHeroMuted, textAlign: 'center', marginTop: spacing.lg },
}));
