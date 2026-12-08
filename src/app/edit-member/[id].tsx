import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import MemberForm from '../../components/MemberForm';
import { Member } from '../../db/database';

export default function EditMemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const [member, setMember] = useState<Member | null>(null);

  useEffect(() => {
    db.getFirstAsync<Member>('SELECT * FROM members WHERE id = ?', Number(id)).then(setMember);
  }, [db, id]);

  if (!member) return <Text style={styles.loading}>Φόρτωση...</Text>;

  return (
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
        await db.runAsync(
          'UPDATE members SET name = ?, member_no = ?, phone = ?, email = ? WHERE id = ?',
          v.name,
          v.memberNo || null,
          v.phone || null,
          v.email || null,
          member.id
        );
        router.back(); // back to the member card
      }}
    />
  );
}

const styles = StyleSheet.create({
  loading: { textAlign: 'center', color: '#777', marginTop: 32 },
});
