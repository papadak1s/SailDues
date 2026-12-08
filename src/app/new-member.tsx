import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import MemberForm from '../components/MemberForm';
import { useToast } from '../components/ui/Toast';

export default function NewMemberScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();

  return (
    <MemberForm
      saveLabel="Αποθήκευση μέλους"
      onSave={async (v) => {
        await db.runAsync(
          'INSERT INTO members (name, member_no, phone, email) VALUES (?, ?, ?, ?)',
          v.name,
          v.memberNo || null,
          v.phone || null,
          v.email || null
        );
        toast(`Το μέλος «${v.name}» προστέθηκε`);
        router.back(); // return to the list
      }}
    />
  );
}
