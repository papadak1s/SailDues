import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, Text, View } from 'react-native';
import PasswordConfirm from '../../components/PasswordConfirm';
import Banner from '../../components/ui/Banner';
import { Avatar, HeaderButton, SectionTitle } from '../../components/ui/bits';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import Icon, { IconName } from '../../components/ui/Icon';
import ListRow from '../../components/ui/ListRow';
import Loading from '../../components/ui/Loading';
import { listContent } from '../../components/ui/Screen';
import { useToast } from '../../components/ui/Toast';
import { CLUB } from '../../config/club';
import { Member, Transaction, euro, isoToGR } from '../../db/database';
import { formatPhone, upperNoAccents } from '../../lib/format';
import { balanceColor, balanceLabel, makeStyles, radius, spacing, type, useTheme } from '../../theme';

// A transaction plus the username of the admin who entered it
type TransactionRow = Transaction & { created_by_name: string | null };

export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();
  const styles = useStyles();
  const { colors } = useTheme();
  const [member, setMember] = useState<Member | null>(null);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [confirming, setConfirming] = useState(false); // deactivate / reactivate box

  const load = useCallback(async () => {
    setMember(await db.getFirstAsync<Member>('SELECT * FROM members WHERE id = ?', Number(id)));
    setTransactions(
      await db.getAllAsync<TransactionRow>(
        `SELECT t.*, a.username AS created_by_name
           FROM transactions t
           LEFT JOIN admins a ON a.id = t.created_by
          WHERE t.member_id = ?
          ORDER BY t.date DESC, t.id DESC`,
        Number(id)
      )
    );
  }, [db, id]);

  // Reload every time we come back to this screen (e.g. after a new payment)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!member) return <Loading />;

  // Cancelled transactions don't count
  const balance = transactions.reduce(
    (sum, t) => (t.cancelled ? sum : sum + (t.type === 'charge' ? t.amount : -t.amount)),
    0
  );
  const color = balanceColor(colors, balance);
  const active = member.active === 1;

  function sms() {
    if (!member?.phone) return;
    const text =
      balance > 0
        ? `Καλησπέρα, σας υπενθυμίζουμε ότι η οφειλή σας προς ${CLUB.name.trim()} είναι ${euro(balance)}. Ευχαριστούμε!`
        : '';
    // iOS separates the body with "&", Android and browsers with "?"
    const sep = Platform.OS === 'ios' ? '&' : '?';
    Linking.openURL(`sms:${member.phone}${text ? `${sep}body=${encodeURIComponent(text)}` : ''}`);
  }

  async function toggleActive() {
    await db.runAsync('UPDATE members SET active = ? WHERE id = ?', active ? 0 : 1, member!.id);
    setConfirming(false);
    toast(active ? 'Το μέλος απενεργοποιήθηκε' : 'Το μέλος ενεργοποιήθηκε ξανά');
    await load();
  }

  const newTransaction = (type: 'charge' | 'payment') =>
    router.push({ pathname: '/new-transaction', params: { memberId: String(member.id), type } });

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: member.name,
          headerRight: () => (
            <HeaderButton
              icon="edit"
              label="Επεξεργασία"
              onPress={() => router.push({ pathname: '/edit-member/[id]', params: { id: String(member.id) } })}
            />
          ),
        }}
      />

      <FlatList
        data={transactions}
        keyExtractor={(t) => String(t.id)}
        contentContainerStyle={listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            {!active ? (
              <Banner tone="warning" title="Ανενεργό μέλος">
                Δεν εμφανίζεται στη λίστα των ενεργών και δεν παίρνει μαζικές χρεώσεις.
              </Banner>
            ) : null}

            <Card>
              <View style={styles.identity}>
                <Avatar name={member.name} size={56} muted={!active} />
                <View style={styles.identityTexts}>
                  <Text style={styles.name}>{member.name}</Text>
                  {member.member_no ? <Text style={styles.sub}>Α.Μ. {member.member_no}</Text> : null}
                  {member.phone ? <Text style={styles.sub}>{formatPhone(member.phone)}</Text> : null}
                  {member.email ? <Text style={styles.sub}>{member.email}</Text> : null}
                </View>
              </View>

              <View style={styles.balanceBox}>
                <Text style={[styles.balance, { color }]}>{euro(Math.abs(balance))}</Text>
                <Text style={[styles.balanceLabel, { color }]}>{upperNoAccents(balanceLabel(balance))}</Text>
              </View>

              {member.phone || member.email ? (
                <View style={styles.contactRow}>
                  {member.phone ? (
                    <Contact icon="call" label="Κλήση" onPress={() => Linking.openURL(`tel:${member.phone}`)} />
                  ) : null}
                  {member.phone ? (
                    <Contact icon="sms" label={balance > 0 ? 'Υπενθύμιση' : 'SMS'} onPress={sms} />
                  ) : null}
                  {member.email ? (
                    <Contact icon="mail" label="Email" onPress={() => Linking.openURL(`mailto:${member.email}`)} />
                  ) : null}
                </View>
              ) : null}
            </Card>

            {active ? (
              <View style={styles.buttons}>
                <Button title="Χρέωση" icon="charge" variant="danger" onPress={() => newTransaction('charge')} style={styles.flex} />
                <Button title="Πληρωμή" icon="payment" variant="success" onPress={() => newTransaction('payment')} style={styles.flex} />
              </View>
            ) : null}

            <SectionTitle>Ιστορικό κινήσεων</SectionTitle>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="history" title="Καμία κίνηση ακόμα" text="Οι χρεώσεις και οι πληρωμές του μέλους θα εμφανίζονται εδώ." />
        }
        renderItem={({ item }) => {
          const isCharge = item.type === 'charge';
          const cancelled = item.cancelled === 1;
          const meta = [
            isoToGR(item.date),
            item.receipt_no ? `Απόδειξη #${item.receipt_no}` : null,
            item.created_by_name ? `από ${item.created_by_name}` : null,
          ]
            .filter(Boolean)
            .join('  ·  ');
          return (
            <ListRow
              icon={isCharge ? 'charge' : 'payment'}
              title={item.description || (isCharge ? 'Χρέωση' : 'Πληρωμή')}
              subtitle={cancelled ? `${meta}  ·  ΑΚΥΡΩΜΕΝΗ` : meta}
              muted={cancelled}
              strike={cancelled}
              onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: String(item.id) } })}
              right={
                <Text
                  style={[
                    styles.amount,
                    { color: cancelled ? colors.textFaint : isCharge ? colors.danger : colors.success },
                    cancelled && styles.strike,
                  ]}
                >
                  {isCharge ? '+' : '−'} {euro(item.amount)}
                </Text>
              }
            />
          );
        }}
        ListFooterComponent={
          <View style={styles.footer}>
            {confirming ? (
              <PasswordConfirm
                danger={active}
                title={active ? 'Απενεργοποίηση μέλους' : 'Επανενεργοποίηση μέλους'}
                message={
                  active
                    ? `Το μέλος «${member.name}» θα κρυφτεί από τη λίστα και δεν θα παίρνει μαζικές χρεώσεις. Οι κινήσεις και οι αποδείξεις του μένουν. Μπορείς να το επανενεργοποιήσεις όποτε θέλεις.`
                    : `Το μέλος «${member.name}» θα εμφανίζεται ξανά στη λίστα.`
                }
                confirmLabel={active ? 'Απενεργοποίηση' : 'Επανενεργοποίηση'}
                onConfirm={toggleActive}
                onCancel={() => setConfirming(false)}
              />
            ) : (
              <Button
                title={active ? 'Απενεργοποίηση μέλους' : 'Επανενεργοποίηση μέλους'}
                icon={active ? 'deactivate' : 'reactivate'}
                variant={active ? 'outlineDanger' : 'outlineSuccess'}
                onPress={() => setConfirming(true)}
              />
            )}
          </View>
        }
      />
    </View>
  );
}

function Contact({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.contact, pressed && { opacity: 0.7 }]}
    >
      <Icon name={icon} size={20} color={colors.primary} />
      <Text style={styles.contactText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  container: { flex: 1, backgroundColor: c.background },
  header: { paddingTop: spacing.lg, gap: spacing.md },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  identityTexts: { flex: 1 },
  name: { ...type.title, color: c.text },
  sub: { ...type.caption, color: c.textMuted, marginTop: 2 },
  balanceBox: {
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: c.surfaceMuted,
  },
  balance: { ...type.amount, fontSize: 32 },
  balanceLabel: { ...type.caption, fontWeight: '700', letterSpacing: 0.6 },
  contactRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  contact: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: c.primarySoft,
  },
  contactText: { ...type.caption, color: c.primary, fontWeight: '600' },
  buttons: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  amount: { ...type.body, ...type.amount },
  strike: { textDecorationLine: 'line-through' },
  footer: { marginTop: spacing.lg, alignItems: 'stretch' },
}));
