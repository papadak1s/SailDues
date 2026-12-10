import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { memberNoTaken } from '@/db/queries';
import { errorMessage } from '@/hooks/useAction';
import { useAuth } from '@/lib/auth';
import { LIMITS, validateEmail, validateMemberNo, validateName, validatePhone } from '@/lib/validation';
import { spacing } from '@/theme';
import Banner from './ui/Banner';
import { SectionTitle } from './ui/bits';
import Button from './ui/Button';
import Card from './ui/Card';
import Screen from './ui/Screen';
import TextField from './ui/TextField';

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
  const [saveError, setSaveError] = useState('');

  async function save() {
    setSaveError('');
    setBusy(true);
    try {
      const e: Errors = {
        name: validateName(name) ?? undefined,
        memberNo: validateMemberNo(memberNo) ?? undefined,
        phone: validatePhone(phone) ?? undefined,
        email: validateEmail(email) ?? undefined,
      };

      // The member number must be unique (ignoring the member being edited)
      if (!e.memberNo && memberNo.trim()) {
        if (await memberNoTaken(db, memberNo.trim(), memberId)) e.memberNo = 'Υπάρχει ήδη μέλος με αυτόν τον αριθμό μητρώου.';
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

      await onSave({
        name: name.trim().replace(/\s+/g, ' '),
        memberNo: memberNo.trim(),
        phone: phone.replace(/[\s-]/g, ''),
        email: email.trim().toLowerCase(),
      });
    } catch (err) {
      setSaveError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Card>
        <TextField
          label="Ονοματεπώνυμο"
          required
          value={name}
          onChangeText={setName}
          maxLength={LIMITS.name}
          autoCapitalize="words"
          placeholder="π.χ. Γιώργος Παπαδόπουλος"
          error={errors.name}
          containerStyle={{ marginTop: 0 }}
        />
        <TextField
          label="Αριθμός μητρώου"
          required
          value={memberNo}
          onChangeText={setMemberNo}
          maxLength={LIMITS.memberNo}
          autoCapitalize="characters"
          placeholder="π.χ. 001"
          error={errors.memberNo}
        />
        <TextField
          label="Τηλέφωνο"
          required
          value={phone}
          onChangeText={(v) => setPhone(v.replace(/[^0-9+\s-]/g, ''))}
          keyboardType="phone-pad"
          maxLength={LIMITS.phone}
          placeholder="69X XXX XXXX"
          error={errors.phone}
        />
        <TextField
          label="Email"
          hint="Προαιρετικό"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={LIMITS.email}
          placeholder="onoma@example.com"
          error={errors.email}
        />
      </Card>

      <SectionTitle>Επιβεβαίωση</SectionTitle>
      <Card>
        <TextField
          label="Κωδικός διαχειριστή"
          required
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={LIMITS.password}
          onSubmitEditing={save}
          error={errors.password}
          containerStyle={{ marginTop: 0 }}
        />
      </Card>

      {saveError ? <Banner tone="danger" style={{ marginTop: spacing.lg }}>{saveError}</Banner> : null}

      <Button title={saveLabel} icon="check" onPress={save} loading={busy} style={{ marginTop: spacing.xl }} />
    </Screen>
  );
}
