import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Platform, Text, TextInput, useWindowDimensions, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppHeader from '@/components/AppHeader';
import RecentTransactions from '@/components/RecentTransactions';
import Banner from '@/components/ui/Banner';
import { Avatar, HeaderButton } from '@/components/ui/bits';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Icon from '@/components/ui/Icon';
import ListRow from '@/components/ui/ListRow';
import { listContent, scrollerStyle } from '@/components/ui/Screen';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { listMembersWithBalance } from '@/db/queries';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { euro, searchKey, upperNoAccents } from '@/lib/format';
import {
  balanceColor,
  balanceLabel,
  makeStyles,
  MAX_WIDTH,
  radius,
  SIDE_PANEL_WIDTH,
  spacing,
  type,
  useTheme,
  WIDE_BREAKPOINT,
  WIDE_WIDTH,
} from '@/theme';

type Filter = 'active' | 'debtors' | 'inactive';

const wideScroller: ViewStyle | undefined =
  Platform.OS === 'web' ? ({ scrollbarGutter: 'stable' } as ViewStyle) : undefined;

const EMPTY: Record<Filter, { title: string; text: string }> = {
  active: { title: 'Δεν υπάρχουν μέλη ακόμα', text: 'Πρόσθεσε το πρώτο μέλος του ομίλου για να ξεκινήσεις.' },
  debtors: { title: 'Κανείς δεν χρωστάει', text: 'Όλα τα ενεργά μέλη είναι εξοφλημένα.' },
  inactive: { title: 'Δεν υπάρχουν ανενεργά μέλη', text: 'Τα μέλη που απενεργοποιείς εμφανίζονται εδώ.' },
};

export default function MembersScreen() {
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // Wide window: recent transactions in a column to the right of the list (otherwise under it)
  const wide = useWindowDimensions().width >= WIDE_BREAKPOINT;
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('active');

  // Reloads every time this screen is shown
  const query = useFocusQuery(listMembersWithBalance);
  const members = query.data ?? [];
  const loaded = query.data !== undefined;

  const activeMembers = members.filter((m) => m.active === 1);
  const inactiveMembers = members.filter((m) => m.active !== 1);
  const debtors = activeMembers.filter((m) => m.balance_cents > 0);
  const totalOwed = debtors.reduce((sum, m) => sum + m.balance_cents, 0);
  // Deactivated members can still owe money: shown separately so it is not forgotten
  const inactiveOwed = inactiveMembers.reduce((sum, m) => sum + Math.max(0, m.balance_cents), 0);

  const byFilter = filter === 'active' ? activeMembers : filter === 'debtors' ? debtors : inactiveMembers;
  // Search ignores accents and case: "μαρια" finds "Μαρία"
  const q = searchKey(search.trim());
  const qDigits = q.replace(/\D/g, '');
  const shown = byFilter.filter(
    (m) =>
      searchKey(m.name).includes(q) ||
      searchKey(m.member_no ?? '').includes(q) ||
      (qDigits.length >= 3 && (m.phone ?? '').replace(/\D/g, '').includes(qDigits))
  );

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => <HeaderButton icon="settings" label="Ρυθμίσεις" onPress={() => router.push('/settings')} />,
          // Two columns: the web header spans both, so the settings button sits above the side panel
          ...(Platform.OS === 'web' && wide ? { header: (props) => <AppHeader {...props} width={WIDE_WIDTH} /> } : {}),
        }}
      />

      <View style={wide ? styles.wideRow : styles.flex}>
        <View style={styles.flex}>
          <FlatList
            data={shown}
            keyExtractor={(m) => String(m.id)}
            // Two columns: keep space for the scrollbar on the right only, so the list lines up with the header
            style={wide ? wideScroller : scrollerStyle}
            contentContainerStyle={wide ? styles.wideListContent : listContent}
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
                  {inactiveOwed > 0 ? (
                    <Text style={styles.inactiveOwed}>+ {euro(inactiveOwed)} από ανενεργά μέλη</Text>
                  ) : null}
                </View>

                {query.error ? (
                  <Banner tone="danger" title="Η λίστα δεν φορτώθηκε">
                    {query.error.message}
                  </Banner>
                ) : null}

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
                    placeholder="Αναζήτηση με όνομα, Α.Μ. ή τηλέφωνο"
                    placeholderTextColor={colors.textFaint}
                    accessibilityLabel="Αναζήτηση μελών"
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
            // Phones: recent transactions under the member list (wide screens show them on the right)
            ListFooterComponent={wide ? undefined : <RecentTransactions />}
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
                      <Text style={[styles.balance, { color: balanceColor(colors, item.balance_cents) }]}>
                        {euro(Math.abs(item.balance_cents))}
                      </Text>
                      <Text style={styles.balanceLabel}>{balanceLabel(item.balance_cents)}</Text>
                    </View>
                  }
                />
              );
            }}
          />

          {/* Clear of the iPhone home indicator */}
          <View style={[styles.bottomBar, wide && styles.wideBottomBar, { paddingBottom: spacing.lg + insets.bottom }]}>
            <Button title="Νέο μέλος" icon="addMember" onPress={() => router.push('/new-member')} />
          </View>
        </View>

        {wide ? <RecentTransactions side style={styles.sidePanel} /> : null}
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
  flex: { flex: 1, minWidth: 0 },
  wideRow: { flex: 1, flexDirection: 'row', width: '100%', maxWidth: WIDE_WIDTH, alignSelf: 'center' },
  wideListContent: { ...listContent, maxWidth: undefined, alignSelf: 'stretch' },
  wideBottomBar: { maxWidth: undefined, alignSelf: 'stretch' },
  sidePanel: { width: SIDE_PANEL_WIDTH, flexGrow: 0 },
  header: { paddingTop: spacing.lg, gap: spacing.md, marginBottom: spacing.md },
  summary: { backgroundColor: c.hero, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center' },
  summaryLabel: { ...type.caption, color: c.onHeroMuted, fontWeight: '600', letterSpacing: 0.6 },
  summaryAmount: { ...type.display, ...type.amount, color: c.onHero, marginVertical: spacing.xs },
  stats: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  stat: { alignItems: 'center', paddingHorizontal: spacing.lg },
  statValue: { ...type.heading, ...type.amount, color: c.onHero },
  statLabel: { ...type.caption, color: c.onHeroMuted },
  inactiveOwed: { ...type.caption, color: c.onHeroMuted, marginTop: spacing.sm },
  statDivider: { width: 1, height: 28, backgroundColor: c.onHeroMuted, opacity: 0.5 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: c.borderStrong,
  },
  searchInput: { ...type.body, flex: 1, paddingVertical: 12, color: c.text },
  balanceBox: { alignItems: 'flex-end' },
  balance: { ...type.body, ...type.amount },
  balanceLabel: { ...type.small, color: c.textMuted },
  bottomBar: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
}));
