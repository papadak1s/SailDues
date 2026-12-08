import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { LIMITS } from '../lib/validation';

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
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setError('');
    if (askReason && !reason.trim()) {
      setError('Γράψε τον λόγο.');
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
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={danger ? styles.boxDanger : styles.box}>
      <Text style={danger ? styles.titleDanger : styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>

      {askReason ? (
        <>
          <Text style={styles.label}>Λόγος *</Text>
          <TextInput style={styles.input} value={reason} onChangeText={setReason} maxLength={LIMITS.description} />
        </>
      ) : null}

      <Text style={styles.label}>Κωδικός διαχειριστή *</Text>
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={LIMITS.password}
        onSubmitEditing={confirm}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.row}>
        <Pressable style={styles.cancel} onPress={onCancel} disabled={busy}>
          <Text style={styles.cancelText}>Άκυρο</Text>
        </Pressable>
        <Pressable style={danger ? styles.confirmDanger : styles.confirm} onPress={confirm} disabled={busy}>
          <Text style={styles.confirmText}>{busy ? 'Περίμενε...' : confirmLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const box = { backgroundColor: 'white', borderRadius: 10, padding: 16, marginTop: 12, borderWidth: 2, borderColor: '#0d47a1' };
const confirmButton = { flex: 1, borderRadius: 8, padding: 12, alignItems: 'center' as const, backgroundColor: '#0d47a1' };

const styles = StyleSheet.create({
  box,
  boxDanger: { ...box, borderColor: '#c62828', backgroundColor: '#fff5f5' },
  title: { fontSize: 16, fontWeight: 'bold', color: '#0d47a1', marginBottom: 6 },
  titleDanger: { fontSize: 16, fontWeight: 'bold', color: '#c62828', marginBottom: 6 },
  message: { fontSize: 14, color: '#333' },
  label: { fontSize: 13, color: '#444', marginBottom: 4, marginTop: 12 },
  input: { backgroundColor: 'white', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#ddd' },
  error: { color: '#c62828', marginTop: 8 },
  row: { flexDirection: 'row', gap: 10, marginTop: 14 },
  cancel: { flex: 1, borderRadius: 8, padding: 12, alignItems: 'center', backgroundColor: '#e0e0e0' },
  cancelText: { fontSize: 15, fontWeight: 'bold', color: '#333' },
  confirm: confirmButton,
  confirmDanger: { ...confirmButton, backgroundColor: '#c62828' },
  confirmText: { color: 'white', fontSize: 15, fontWeight: 'bold' },
});
