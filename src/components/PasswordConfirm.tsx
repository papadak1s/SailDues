import { useState } from 'react';
import { Text, View } from 'react-native';
import { errorMessage } from '@/hooks/useAction';
import { useAuth } from '@/lib/auth';
import { LIMITS } from '@/lib/validation';
import { makeStyles, radius, spacing, type, useTheme } from '@/theme';
import Button from './ui/Button';
import Icon from './ui/Icon';
import TextField from './ui/TextField';

type Props = {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean; // red confirm button for actions like cancel / deactivate
  askReason?: boolean; // show a required "reason" field
  onConfirm: (reason: string) => Promise<void> | void;
  onCancel: () => void;
};

// A box that asks for the admin password (and optionally a reason) before an important action.
export default function PasswordConfirm({ title, message, confirmLabel, danger, askReason, onConfirm, onCancel }: Props) {
  const { verifyPassword } = useAuth();
  const styles = useStyles();
  const { colors } = useTheme();
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setError('');
    setReasonError('');
    if (askReason && !reason.trim()) {
      setReasonError('Γράψε τον λόγο.');
      return;
    }
    if (!password) {
      setError('Γράψε τον κωδικό διαχειριστή για να επιβεβαιώσεις.');
      return;
    }
    setBusy(true);
    try {
      if (!(await verifyPassword(password))) {
        setError('Λάθος κωδικός διαχειριστή.');
        setPassword('');
        return;
      }
      await onConfirm(reason.trim());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const accent = danger ? colors.danger : colors.primary;

  return (
    <View style={[styles.box, { borderColor: accent }]}>
      <View style={styles.head}>
        <Icon name={danger ? 'warning' : 'lock'} size={20} color={accent} />
        <Text style={[styles.title, { color: accent }]}>{title}</Text>
      </View>
      <Text style={styles.message}>{message}</Text>

      {askReason ? (
        <TextField label="Λόγος" required value={reason} onChangeText={setReason} maxLength={LIMITS.description} error={reasonError} />
      ) : null}

      <TextField
        label="Κωδικός διαχειριστή"
        required
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={LIMITS.password}
        autoFocus
        onSubmitEditing={confirm}
        error={error}
      />

      <View style={styles.row}>
        <Button title="Άκυρο" variant="secondary" onPress={onCancel} disabled={busy} style={styles.flex} />
        <Button
          title={confirmLabel}
          variant={danger ? 'danger' : 'primary'}
          onPress={confirm}
          loading={busy}
          style={styles.flex}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  box: { backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.lg, borderWidth: 1.5 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  title: { ...type.heading },
  message: { ...type.body, color: c.text, lineHeight: 21 },
  row: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  flex: { flex: 1 },
}));
