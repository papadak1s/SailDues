import { useRouter } from 'expo-router';
import { useState } from 'react';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Screen from '@/components/ui/Screen';
import TextField from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { useAction } from '@/hooks/useAction';
import { useAuth } from '@/lib/auth';
import { LIMITS, validateUsername } from '@/lib/validation';
import { spacing } from '@/theme';

// Changes the username of the administrator account
export default function AccountScreen() {
  const { admin, changeUsername } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const save = useAction();
  const [username, setUsername] = useState(admin?.username ?? '');
  const [password, setPassword] = useState('');

  function submit() {
    const err = validateUsername(username);
    if (err) {
      save.setError(err);
      return;
    }
    if (!password) {
      save.setError('Γράψε τον κωδικό διαχειριστή για να επιβεβαιώσεις.');
      return;
    }
    save.run(async () => {
      if (!(await changeUsername(password, username))) {
        save.setError('Λάθος κωδικός διαχειριστή.');
        setPassword('');
        return;
      }
      toast('Το όνομα χρήστη άλλαξε');
      router.back();
    });
  }

  const common = { autoCapitalize: 'none', autoCorrect: false } as const;

  return (
    <Screen>
      <Banner tone="info">Από την επόμενη σύνδεση θα χρησιμοποιείς το νέο όνομα χρήστη.</Banner>
      <Card style={{ marginTop: spacing.lg }}>
        <TextField
          label="Όνομα χρήστη"
          required
          value={username}
          onChangeText={setUsername}
          maxLength={LIMITS.username}
          hint="Λατινικά γράμματα, αριθμοί, τελεία, παύλα."
          containerStyle={{ marginTop: 0 }}
          {...common}
        />
        <TextField
          label="Κωδικός διαχειριστή"
          required
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          maxLength={LIMITS.password}
          onSubmitEditing={submit}
          {...common}
        />
      </Card>

      {save.error ? <Banner tone="danger" style={{ marginTop: spacing.lg }}>{save.error}</Banner> : null}

      <Button title="Αποθήκευση" icon="check" onPress={submit} loading={save.busy} style={{ marginTop: spacing.xl }} />
    </Screen>
  );
}
