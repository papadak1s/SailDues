import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import MemberForm from '@/components/MemberForm';
import { useToast } from '@/components/ui/Toast';
import { insertMember } from '@/db/queries';

export default function NewMemberScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();

  return (
    <MemberForm
      saveLabel="Αποθήκευση μέλους"
      onSave={async (v) => {
        await insertMember(db, v);
        toast(`Το μέλος «${v.name}» προστέθηκε`);
        router.back(); // return to the list
      }}
    />
  );
}
