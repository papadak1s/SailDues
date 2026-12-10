import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Banner from '@/components/ui/Banner';
import { Logo } from '@/components/ui/bits';
import Button from '@/components/ui/Button';
import TextField from '@/components/ui/TextField';
import { errorMessage } from '@/hooks/useAction';
import { useClub } from '@/hooks/useClub';
import { MAX_LOGIN_ATTEMPTS, useAuth } from '@/lib/auth';
import { LIMITS } from '@/lib/validation';
import { makeStyles, radius, spacing, type } from '@/theme';

export default function LoginScreen() {
  const { login } = useAuth();
  const styles = useStyles();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [missing, setMissing] = useState({ username: false, password: false }); // empty fields to mark red
  // The card starts at a fixed distance from the top, so it does not jump when a message appears
  const { height } = useWindowDimensions();
  const topSpace = Math.max(spacing.xl, Math.round(height * 0.12));
  const [busy, setBusy] = useState(false);
  const club = useClub();

  // The lock after too many wrong passwords is kept in the database, so a page reload does not reset it
  async function onLogin() {
    setError('');
    setMissing({ username: !username.trim(), password: !password });
    if (!username.trim() || !password) {
      setError('Συμπλήρωσε όνομα χρήστη και κωδικό.');
      return;
    }
    setBusy(true);
    try {
      const r = await login(username, password);
      if (r.ok) return; // the app switches to the member list by itself
      setPassword('');
      if (r.lockedSeconds > 0) {
        setError(`Πολλές λάθος προσπάθειες. Δοκίμασε ξανά σε ${r.lockedSeconds} δευτερόλεπτα.`);
      } else {
        setError(`Λάθος όνομα χρήστη ή κωδικός. (${MAX_LOGIN_ATTEMPTS - r.attemptsLeft}/${MAX_LOGIN_ATTEMPTS})`);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: topSpace }]} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Logo size={64} />
          <Text style={styles.club}>{club.name.trim()}</Text>

          <Text style={styles.title}>Σύνδεση διαχειριστή</Text>

          <TextField
            label="Όνομα χρήστη"
            value={username}
            onChangeText={(v) => {
              setUsername(v);
              setMissing((m) => ({ ...m, username: false }));
            }}
            invalid={missing.username}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            maxLength={LIMITS.username}
          />
          <TextField
            label="Κωδικός"
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              setMissing((m) => ({ ...m, password: false }));
            }}
            invalid={missing.password}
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
  scroll: { flexGrow: 1, padding: spacing.lg },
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
