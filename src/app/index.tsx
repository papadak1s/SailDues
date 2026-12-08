import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { Avatar, HeaderButton } from '../components/ui/bits';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Icon from '../components/ui/Icon';
import ListRow from '../components/ui/ListRow';
import { listContent } from '../components/ui/Screen';
import SegmentedControl from '../components/ui/SegmentedControl';
import { upperNoAccents } from '../lib/format';
import { MEMBERS_WITH_BALANCE_SQL, MemberWithBalance, euro } from '../db/database';
import { balanceColor, balanceLabel, makeStyles, MAX_WIDTH, radius, spacing, type, useTheme } from '../theme';

type Filter = 'active' | 'debtors' | 'inactive';

const EMPTY: Record<Filter, { title: string; text: string }> = {
  active: { title: 'Δεν υπάρχουν μέλη ακόμα', text: 'Πρόσθεσε το πρώτο μέλος του ομίλου για να ξεκινήσεις.' },
  debtors: { title: 'Κανείς δεν χρωστάει', text: 'Όλα τα ενεργά μέλη είναι εξοφλημένα.' },
  inactive: { title: 'Δεν υπάρχουν ανενεργά μέλη', text: 'Τα μέλη που απενεργοποιείς εμφανίζονται εδώ.' },
};

export default function MembersScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const [members, setMembers] = useState<MemberWithBalance[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('active');

  // Reload the list every time this screen is shown
  useFocusEffect(
    useCallback(() => {
      db.getAllAsync<MemberWithBalance>(MEMBERS_WITH_BALANCE_SQL).then((rows) => {
        setMembers(rows);
        setLoaded(true);
      });
    }, [db])
  );

  const activeMembers = members.filter((m) => m.active === 1);
  const inactiveMembers = members.filter((m) => m.active !== 1);
  const debtors = activeMembers.filter((m) => m.balance > 0);
  const totalOwed = debtors.reduce((sum, m) => sum + m.balance, 0);

  const byFilter = filter === 'active' ? activeMembers : filter === 'debtors' ? debtors : inactiveMembers;
  const q = search.trim().toLowerCase();
  const shown = byFilter.filter(
    (m) => m.name.toLowerCase().includes(q) || (m.member_no ?? '').toLowerCase().includes(q)
  );

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => <HeaderButton icon="settings" label="Ρυθμίσεις" onPress={() => router.push('/settings')} />,
        }}
      />

      <FlatList
        data={shown}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={listContent}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.summary}>
              <Text style={styles.summaryLabel}>{upperNoAccents('Σύνολο οφειλών')}</Text>
              <Text style={styles.summaryAmount}>{euro(totalOwed)}</Text>
              <View style={styles.stats}>
                <Stat value={activeMembers.length} label="ενεργά μέλη" />
                <View style={styles.statDivider} />
                <Stat value={debtors.length} label="χρωστάνε" />
              </View>
            </View>

            <SegmentedControl
              value={filter}
              onChange={setFilter}
              options={[
                { key: 'active', label: 'Ενεργά', count: activeMembers.length },
                { key: 'debtors', label: 'Οφειλέτες', count: debtors.length },
                { key: 'inactive', label: 'Ανενεργά', count: inactiveMembers.length },
              ]}
            />

            <View style={styles.search}>
              <Icon name="search" size={20} color={colors.textFaint} />
              <TextInput
                style={styles.searchInput}
                placeholder="Αναζήτηση με όνομα ή αριθμό μητρώου"
                placeholderTextColor={colors.textFaint}
                value={search}
                onChangeText={setSearch}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          !loaded ? undefined : q ? (
            <EmptyState icon="search" title="Κανένα αποτέλεσμα" text={`Δεν βρέθηκε μέλος για «${search.trim()}».`} />
          ) : (
            <EmptyState
              icon={filter === 'inactive' ? 'deactivate' : filter === 'debtors' ? 'check' : 'members'}
              title={EMPTY[filter].title}
              text={EMPTY[filter].text}
              actionLabel={filter === 'active' ? 'Πρόσθεσε μέλος' : undefined}
              onAction={() => router.push('/new-member')}
            />
          )
        }
        renderItem={({ item }) => {
          const active = item.active === 1;
          return (
            <ListRow
              title={item.name}
              subtitle={item.member_no ? `Α.Μ. ${item.member_no}` : undefined}
              left={<Avatar name={item.name} muted={!active} />}
              muted={!active}
              onPress={() => router.push({ pathname: '/member/[id]', params: { id: String(item.id) } })}
              right={
                <View style={styles.balanceBox}>
                  <Text style={[styles.balance, { color: balanceColor(colors, item.balance) }]}>
                    {euro(Math.abs(item.balance))}
                  </Text>
                  <Text style={styles.balanceLabel}>{balanceLabel(item.balance)}</Text>
                </View>
              }
            />
          );
        }}
      />

      <View style={styles.bottomBar}>
        <Button title="Νέο μέλος" icon="addMember" onPress={() => router.push('/new-member')} />
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: { flex: 1, backgroundColor: c.background },
  header: { paddingTop: spacing.lg, gap: spacing.md, marginBottom: spacing.md },
  summary: { backgroundColor: c.hero, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center' },
  summaryLabel: { ...type.caption, color: c.onHeroMuted, fontWeight: '600', letterSpacing: 0.6 },
  summaryAmount: { ...type.amount, fontSize: 34, color: c.onHero, marginVertical: spacing.xs },
  stats: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  stat: { alignItems: 'center', paddingHorizontal: spacing.lg },
  statValue: { ...type.heading, ...type.amount, color: c.onHero },
  statLabel: { ...type.caption, color: c.onHeroMuted },
  statDivider: { width: 1, height: 28, backgroundColor: c.onHeroMuted, opacity: 0.5 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: c.border,
  },
  searchInput: { ...type.body, flex: 1, paddingVertical: 12, color: c.text },
  balanceBox: { alignItems: 'flex-end' },
  balance: { ...type.body, ...type.amount },
  balanceLabel: { ...type.caption, fontSize: 12, color: c.textMuted },
  bottomBar: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
}));
