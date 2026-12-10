import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { memberNoTaken } from '@/db/queries';
import { errorMessage } from '@/hooks/useAction';
import { LIMITS, validateEmail, validateMemberNo, validateName, validatePhone } from '@/lib/validation';
import { spacing } from '@/theme';
import PasswordConfirm from './PasswordConfirm';
import Banner from './ui/Banner';
import Button from './ui/Button';
import Card from './ui/Card';
import Screen from './ui/Screen';
import TextField, { TextFieldHandle } from './ui/TextField';

export type MemberValues = { name: string; memberNo: string; phone: string; email: string };

type Props = {
  initial?: MemberValues;
  memberId?: number; // set when editing, so the member's own number doesn't count as a duplicate
  saveLabel: string;
  onSave: (values: MemberValues) => Promise<void>; // receives cleaned-up values
};

type Field = keyof MemberValues;
type Errors = Partial<Record<Field, string>>;
const ORDER: Field[] = ['name', 'memberNo', 'phone', 'email'];

// The member form used by both "Νέο μέλος" and "Επεξεργασία μέλους".
// Step 1: check the fields (the cursor jumps to the first wrong one).
// Step 2: confirm with the admin password, in a box that opens under the form.
export default function MemberForm({ initial, memberId, saveLabel, onSave }: Props) {
  const db = useSQLiteContext();
  const [values, setValues] = useState<MemberValues>(initial ?? { name: '', memberNo: '', phone: '', email: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [checking, setChecking] = useState(false);
  const [confirming, setConfirming] = useState<MemberValues | null>(null);
  const [saveError, setSaveError] = useState('');
  const nameRef = useRef<TextFieldHandle>(null);
  const memberNoRef = useRef<TextFieldHandle>(null);
  const phoneRef = useRef<TextFieldHandle>(null);
  const emailRef = useRef<TextFieldHandle>(null);
  const refs = { name: nameRef, memberNo: memberNoRef, phone: phoneRef, email: emailRef };

  // Typing in a field clears its error and closes the confirmation box
  function set(field: Field, v: string) {
    setValues({ ...values, [field]: v });
    if (errors[field]) setErrors({ ...errors, [field]: undefined });
    setConfirming(null);
  }

  async function check() {
    setSaveError('');
    setChecking(true);
    try {
      const e: Errors = {
        name: validateName(values.name) ?? undefined,
        memberNo: validateMemberNo(values.memberNo) ?? undefined,
        phone: validatePhone(values.phone) ?? undefined,
        email: validateEmail(values.email) ?? undefined,
      };
      // The member number must be unique (ignoring the member being edited)
      if (!e.memberNo && (await memberNoTaken(db, values.memberNo.trim(), memberId))) {
        e.memberNo = 'Υπάρχει ήδη μέλος με αυτόν τον αριθμό μητρώου.';
      }
      setErrors(e);
      const firstWrong = ORDER.find((f) => e[f]);
      if (firstWrong) {
        refs[firstWrong].current?.focus();
        return;
      }
      setConfirming({
        name: values.name.trim().replace(/\s+/g, ' '),
        memberNo: values.memberNo.trim(),
        phone: values.phone.replace(/[\s-]/g, ''),
        email: values.email.trim().toLowerCase(),
      });
    } catch (err) {
      setSaveError(errorMessage(err));
    } finally {
      setChecking(false);
    }
  }

  return (
    <Screen>
      <Card>
        <TextField
          ref={nameRef}
          label="Ονοματεπώνυμο"
          required
          value={values.name}
          onChangeText={(v) => set('name', v)}
          maxLength={LIMITS.name}
          autoCapitalize="words"
          placeholder="π.χ. Γιώργος Παπαδόπουλος"
          error={errors.name}
          containerStyle={{ marginTop: 0 }}
        />
        <TextField
          ref={memberNoRef}
          label="Αριθμός μητρώου"
          required
          value={values.memberNo}
          onChangeText={(v) => set('memberNo', v)}
          maxLength={LIMITS.memberNo}
          autoCapitalize="characters"
          placeholder="π.χ. 001"
          error={errors.memberNo}
        />
        <TextField
          ref={phoneRef}
          label="Τηλέφωνο"
          required
          value={values.phone}
          onChangeText={(v) => set('phone', v.replace(/[^0-9+\s-]/g, ''))}
          keyboardType="phone-pad"
          maxLength={LIMITS.phone}
          placeholder="69X XXX XXXX"
          error={errors.phone}
        />
        <TextField
          ref={emailRef}
          label="Email"
          hint="Προαιρετικό"
          value={values.email}
          onChangeText={(v) => set('email', v)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={LIMITS.email}
          placeholder="onoma@example.com"
          error={errors.email}
          onSubmitEditing={check}
        />
      </Card>

      {saveError ? <Banner tone="danger" style={{ marginTop: spacing.lg }}>{saveError}</Banner> : null}

      {confirming ? (
        <PasswordConfirm
          title="Επιβεβαίωση"
          message={`Γράψε τον κωδικό διαχειριστή για να αποθηκευτεί το μέλος «${confirming.name}».`}
          confirmLabel={saveLabel}
          onConfirm={() => onSave(confirming)}
          onCancel={() => setConfirming(null)}
        />
      ) : (
        <Button title={saveLabel} icon="check" onPress={check} loading={checking} style={{ marginTop: spacing.xl }} />
      )}
    </Screen>
  );
}
