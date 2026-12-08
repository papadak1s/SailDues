import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import MemberForm from '../components/MemberForm';

export default function NewMemberScreen() {
  const db = useSQLiteContext();
  const router = useRouter();

  return (
    <MemberForm
      saveLabel="Αποθήκευση"
      onSave={async (v) => {
        await db.runAsync(
          'INSERT INTO members (name, member_no, phone, email) VALUES (?, ?, ?, ?)',
          v.name,
          v.memberNo || null,
          v.phone || null,
          v.email || null
        );
        router.back(); // return to the list
      }}
    />
  );
}
