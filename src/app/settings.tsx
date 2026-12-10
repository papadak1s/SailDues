import { Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import Banner from '@/components/ui/Banner';
import { Avatar, SectionTitle } from '@/components/ui/bits';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { IconName } from '@/components/ui/Icon';
import ListRow from '@/components/ui/ListRow';
import Screen from '@/components/ui/Screen';
import { useAuth } from '@/lib/auth';
import { makeStyles, spacing, type } from '@/theme';

const GROUPS: { title: string; items: { href: Href; icon: IconName; label: string; hint: string }[] }[] = [
  {
    title: 'Χρεώσεις',
    items: [
      { href: '/bulk-charge', icon: 'bulk', label: 'Μαζική χρέωση', hint: 'Μία χρέωση σε όλα τα ενεργά μέλη' },
      { href: '/pricing', icon: 'pricing', label: 'Τιμοκατάλογος', hint: 'Τιμές μηνιαίας, τρίμηνης, ετήσιας συνδρομής' },
    ],
  },
  {
    title: 'Όμιλος',
    items: [
      { href: '/club', icon: 'club', label: 'Στοιχεία ομίλου', hint: 'Επωνυμία, διεύθυνση, ΑΦΜ για τις αποδείξεις' },
    ],
  },
  {
    title: 'Δεδομένα και ασφάλεια',
    items: [
      { href: '/data', icon: 'backup', label: 'Δεδομένα', hint: 'Αντίγραφο ασφαλείας, επαναφορά, εξαγωγή σε Excel' },
      { href: '/change-password', icon: 'key', label: 'Αλλαγή κωδικού', hint: 'Κωδικός διαχειριστή' },
      { href: '/account', icon: 'person', label: 'Όνομα χρήστη', hint: 'Το όνομα με το οποίο συνδέεσαι' },
    ],
  },
];

export default function SettingsScreen() {
  const { admin, logout, usesDefaultPassword } = useAuth();
  const router = useRouter();
  const styles = useStyles();
  const [defaultPassword, setDefaultPassword] = useState(false);

  // Check again every time we come back (e.g. after changing the password)
  useFocusEffect(
    useCallback(() => {
      usesDefaultPassword()
        .then(setDefaultPassword)
        .catch(() => setDefaultPassword(false));
    }, [usesDefaultPassword])
  );

  return (
    <Screen>
      <Card style={styles.user}>
        <Avatar name={admin?.username ?? '?'} size={48} />
        <View style={styles.userTexts}>
          <Text style={styles.userLabel}>Συνδεδεμένος ως</Text>
          <Text style={styles.userName}>{admin?.username}</Text>
        </View>
      </Card>

      {defaultPassword ? (
        <Banner
          tone="warning"
          title="Δοκιμαστικός κωδικός"
          action={{ label: 'Αλλαγή κωδικού', onPress: () => router.push('/change-password') }}
          style={styles.warning}
        >
          Είναι δημόσιος. Άλλαξέ τον πριν μπουν πραγματικά δεδομένα.
        </Banner>
      ) : null}

      {GROUPS.map((g) => (
        <View key={g.title}>
          <SectionTitle>{g.title}</SectionTitle>
          {g.items.map((item) => (
            <ListRow
              key={item.label}
              icon={item.icon}
              title={item.label}
              subtitle={item.hint}
              onPress={() => router.push(item.href)}
            />
          ))}
        </View>
      ))}

      <Button title="Αποσύνδεση" icon="logout" variant="outlineDanger" onPress={logout} style={styles.logout} />
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  user: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  userTexts: { flex: 1 },
  userLabel: { ...type.caption, color: c.textMuted },
  userName: { ...type.heading, color: c.text },
  warning: { marginTop: spacing.lg },
  logout: { marginTop: spacing.xl },
}));
