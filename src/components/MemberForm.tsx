import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { useAuth } from '../lib/auth';
import { LIMITS, validateEmail, validateMemberNo, validateName, validatePhone } from '../lib/validation';

export type MemberValues = { name: string; memberNo: string; phone: string; email: string };

type Props = {
  initial?: MemberValues;
  memberId?: number; // set when editing, so the member's own number doesn't count as a duplicate
  saveLabel: string;
  onSave: (values: MemberValues) => Promise<void>; // receives cleaned-up values
};

type Errors = { name?: string; memberNo?: string; phone?: string; email?: string; password?: string };

// The member form used by both "Νέο μέλος" and "Επεξεργασία μέλους".
export default function MemberForm({ initial, memberId, saveLabel, onSave }: Props) {
  const db = useSQLiteContext();
  const { verifyPassword } = useAuth();
  const [name, setName] = useState(initial?.name ?? '');
  const [memberNo, setMemberNo] = useState(initial?.memberNo ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  async function save() {
    const e: Errors = {
      name: validateName(name) ?? undefined,
      memberNo: validateMemberNo(memberNo) ?? undefined,
      phone: validatePhone(phone) ?? undefined,
      email: validateEmail(email) ?? undefined,
    };

    // The member number must be unique (ignoring the member being edited)
    if (!e.memberNo && memberNo.trim()) {
      const exists = await db.getFirstAsync(
        'SELECT id FROM members WHERE member_no = ? AND id != ?',
        memberNo.trim(),
        memberId ?? -1
      );
      if (exists) e.memberNo = 'Υπάρχει ήδη μέλος με αυτόν τον αριθμό μητρώου.';
    }

    // The admin must confirm with their password
    if (!password) {
      e.password = 'Γράψε τον κωδικό διαχειριστή για να επιβεβαιώσεις.';
    } else if (!(await verifyPassword(password))) {
      e.password = 'Λάθος κωδικός διαχειριστή.';
      setPassword('');
    }

    setErrors(e);
    if (e.name || e.memberNo || e.phone || e.email || e.password) return;

    setBusy(true);
    try {
      await onSave({
        name: name.trim().replace(/\s+/g, ' '),
        memberNo: memberNo.trim(),
        phone: phone.replace(/[\s-]/g, ''),
        email: email.trim().toLowerCase(),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.label}>Ονοματεπώνυμο *</Text>
      <TextInput
        style={errors.name ? styles.inputError : styles.input}
        value={name}
        onChangeText={setName}
        maxLength={LIMITS.name}
        autoCapitalize="words"
      />
      {errors.name ? <Text style={styles.error}>{errors.name}</Text> : null}

      <Text style={styles.label}>Αριθμός μητρώου *</Text>
      <TextInput
        style={errors.memberNo ? styles.inputError : styles.input}
        value={memberNo}
        onChangeText={setMemberNo}
        maxLength={LIMITS.memberNo}
        autoCapitalize="characters"
      />
      {errors.memberNo ? <Text style={styles.error}>{errors.memberNo}</Text> : null}

      <Text style={styles.label}>Τηλέφωνο *</Text>
      <TextInput
        style={errors.phone ? styles.inputError : styles.input}
        value={phone}
        onChangeText={(v) => setPhone(v.replace(/[^0-9+\s-]/g, ''))}
        keyboardType="phone-pad"
        maxLength={LIMITS.phone}
      />
      {errors.phone ? <Text style={styles.error}>{errors.phone}</Text> : null}

      <Text style={styles.label}>Email *</Text>
      <TextInput
        style={errors.email ? styles.inputError : styles.input}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={LIMITS.email}
        placeholder="onoma@domain.gr"
      />
      {errors.email ? <Text style={styles.error}>{errors.email}</Text> : null}

      <Text style={styles.label}>Κωδικός διαχειριστή *</Text>
      <TextInput
        style={errors.password ? styles.inputError : styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={LIMITS.password}
        onSubmitEditing={save}
      />
      {errors.password ? <Text style={styles.error}>{errors.password}</Text> : null}

      <Pressable style={styles.button} onPress={save} disabled={busy}>
        <Text style={styles.buttonText}>{busy ? 'Περίμενε...' : saveLabel}</Text>
      </Pressable>
    </ScrollView>
  );
}

const input = { backgroundColor: 'white', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#ddd' };

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  label: { fontSize: 14, color: '#444', marginBottom: 4, marginTop: 12 },
  input,
  inputError: { ...input, borderColor: '#c62828', borderWidth: 2 },
  error: { color: '#c62828', marginTop: 4, fontSize: 13 },
  button: { backgroundColor: '#0d47a1', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24, marginBottom: 32 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
