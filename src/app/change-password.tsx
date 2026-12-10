import { useRouter } from 'expo-router';
import { useState } from 'react';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Screen from '@/components/ui/Screen';
import TextField from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/hooks/useAction';
import { useAuth } from '@/lib/auth';
import { LIMITS, validateNewPassword } from '@/lib/validation';
import { spacing } from '@/theme';

export default function ChangePasswordScreen() {
  const { changePassword, mustChangePassword, logout } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Production builds, first login: the public default password must be replaced before anything else
  const forced = mustChangePassword;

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
    try {
      if (!(await changePassword(current, next))) {
        setError('Ο τωρινός κωδικός είναι λάθος.');
        setCurrent('');
        return;
      }
      toast('Ο κωδικός άλλαξε');
      // First login: there is no screen to go back to, so open the member list
      if (forced) router.replace('/');
      else router.back();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const common = { secureTextEntry: true, autoCapitalize: 'none', autoCorrect: false, maxLength: LIMITS.password } as const;

  return (
    <Screen>
      {forced ? (
        <Banner tone="warning" title="Όρισε δικό σου κωδικό">
          Ο αρχικός κωδικός είναι δημόσιος. Για να προστατευτούν τα δεδομένα των μελών, όρισε νέο κωδικό πριν
          συνεχίσεις. Κράτα τον κάπου ασφαλές: δεν υπάρχει τρόπος επαναφοράς από την εφαρμογή.
        </Banner>
      ) : (
        <Banner tone="info">
          Από εδώ και πέρα θα συνδέεσαι με τον νέο κωδικό. Κράτα τον κάπου ασφαλές: αν τον ξεχάσεις, δεν υπάρχει
          τρόπος επαναφοράς από την εφαρμογή.
        </Banner>
      )}

      <Card style={{ marginTop: spacing.lg }}>
        <TextField label="Τωρινός κωδικός" required value={current} onChangeText={setCurrent} {...common} containerStyle={{ marginTop: 0 }} />
        <TextField
          label="Νέος κωδικός"
          required
          value={next}
          onChangeText={setNext}
          hint="Τουλάχιστον 8 χαρακτήρες, με γράμμα και αριθμό."
          {...common}
        />
        <TextField label="Επιβεβαίωση νέου κωδικού" required value={confirm} onChangeText={setConfirm} onSubmitEditing={save} {...common} />
      </Card>

      {error ? <Banner tone="danger" style={{ marginTop: spacing.lg }}>{error}</Banner> : null}

      <Button title="Αλλαγή κωδικού" icon="key" onPress={save} loading={busy} style={{ marginTop: spacing.xl }} />
      {forced ? (
        <Button
          title="Αποσύνδεση"
          icon="logout"
          variant="textDanger"
          small
          onPress={logout}
          style={{ marginTop: spacing.md, alignSelf: 'center' }}
        />
      ) : null}
    </Screen>
  );
}
