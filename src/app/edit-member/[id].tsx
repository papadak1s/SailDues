import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import MemberForm from '@/components/MemberForm';
import QueryState, { idParam } from '@/components/ui/QueryState';
import { useToast } from '@/components/ui/Toast';
import { getMember, updateMember } from '@/db/queries';
import { useFocusQuery } from '@/hooks/useFocusQuery';

export default function EditMemberScreen() {
  const memberId = idParam(useLocalSearchParams<{ id: string }>().id);
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();
  const query = useFocusQuery(
    (d) => (memberId === null ? Promise.resolve(null) : getMember(d, memberId)),
    memberId ?? -1
  );

  return (
    <QueryState query={query} notFound="Το μέλος δεν βρέθηκε">
      {(member) => (
        <MemberForm
          memberId={member.id}
          initial={{
            name: member.name,
            memberNo: member.member_no ?? '',
            phone: member.phone ?? '',
            email: member.email ?? '',
          }}
          saveLabel="Αποθήκευση αλλαγών"
          onSave={async (v) => {
            await updateMember(db, member.id, v);
            toast('Οι αλλαγές αποθηκεύτηκαν');
            router.back(); // back to the member card
          }}
        />
      )}
    </QueryState>
  );
}
