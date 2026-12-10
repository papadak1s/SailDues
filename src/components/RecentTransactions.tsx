import { useRouter } from 'expo-router';
import { ScrollView, StyleProp, Text, View, ViewStyle } from 'react-native';
import Banner from '@/components/ui/Banner';
import ListRow from '@/components/ui/ListRow';
import { listRecentTransactions } from '@/db/queries';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { isoToGR } from '@/lib/dates';
import { euro, upperNoAccents } from '@/lib/format';
import { makeStyles, spacing, type, useTheme } from '@/theme';

// The last transactions of all members: a side panel with its own scroll on wide screens (`side`),
// or a plain section under the member list on phones
export default function RecentTransactions({ style, side = false }: { style?: StyleProp<ViewStyle>; side?: boolean }) {
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const query = useFocusQuery((db) => listRecentTransactions(db));
  const rows = query.data;

  const content = (
    <>
      <Text style={styles.title} accessibilityRole="header">
        {upperNoAccents('Πρόσφατες κινήσεις')}
      </Text>

      {query.error ? (
        <Banner tone="danger" title="Οι κινήσεις δεν φορτώθηκαν">
          {query.error.message}
        </Banner>
      ) : rows && rows.length === 0 ? (
        <Text style={styles.empty}>Δεν υπάρχουν κινήσεις ακόμα. Οι χρεώσεις και οι πληρωμές θα εμφανίζονται εδώ.</Text>
      ) : (
        rows?.map((t) => {
          const isCharge = t.type === 'charge';
          const cancelled = t.cancelled === 1;
          const what = t.description || (isCharge ? 'Χρέωση' : 'Πληρωμή');
          return (
            <ListRow
              key={t.id}
              icon={isCharge ? 'charge' : 'payment'}
              iconTone={cancelled ? 'muted' : isCharge ? 'primary' : 'success'}
              title={t.member_name}
              subtitle={`${isoToGR(t.date)}  ·  ${cancelled ? 'Ακυρωμένη' : what}`}
              muted={cancelled}
              onPress={() =>
                router.push({
                  pathname: '/transaction/[id]',
                  params: { id: String(t.id) },
                })
              }
              right={
                <Text
                  style={[
                    styles.amount,
                    {
                      color: cancelled ? colors.textFaint : isCharge ? colors.danger : colors.success,
                    },
                    cancelled && styles.strike,
                  ]}
                >
                  {isCharge ? '+' : '−'} {euro(t.amount_cents)}
                </Text>
              }
            />
          );
        })
      )}
    </>
  );

  return side ? (
    <ScrollView style={style} contentContainerStyle={styles.sideContent}>
      {content}
    </ScrollView>
  ) : (
    <View style={[styles.section, style]}>{content}</View>
  );
}

const useStyles = makeStyles((c) => ({
  sideContent: { paddingTop: spacing.lg, paddingRight: spacing.lg, paddingBottom: spacing.xxl },
  section: { marginTop: spacing.xl },
  title: {
    ...type.caption,
    color: c.textMuted,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
  },
  empty: { ...type.body, color: c.textMuted },
  amount: { ...type.body, ...type.amount },
  strike: { textDecorationLine: 'line-through' },
}));
