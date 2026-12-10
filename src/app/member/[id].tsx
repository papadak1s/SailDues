import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { FlatList, Linking, Platform, Pressable, Text, View } from 'react-native';
import PasswordConfirm from '@/components/PasswordConfirm';
import Banner from '@/components/ui/Banner';
import { Avatar, HeaderButton, SectionTitle } from '@/components/ui/bits';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import Icon, { IconName } from '@/components/ui/Icon';
import ListRow from '@/components/ui/ListRow';
import QueryState, { idParam } from '@/components/ui/QueryState';
import { listContent, scrollerStyle } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { getMember, getMemberBalance, listMemberTransactions, setMemberActive, type TransactionRow } from '@/db/queries';
import type { Member } from '@/db/types';
import { errorMessage } from '@/hooks/useAction';
import { useClub } from '@/hooks/useClub';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { isoToGR } from '@/lib/dates';
import { CAN_CALL_AND_TEXT } from '@/lib/device';
import { euro, formatPhone, upperNoAccents } from '@/lib/format';
import { balanceColor, balanceLabel, makeStyles, radius, spacing, type, useTheme } from '@/theme';

type MemberData = { member: Member; transactions: TransactionRow[]; balance: number };

export default function MemberScreen() {
  const memberId = idParam(useLocalSearchParams<{ id: string }>().id);

  // Reloads every time we come back to this screen (e.g. after a new payment)
  const query = useFocusQuery(async (db): Promise<MemberData | null> => {
    const member = memberId === null ? null : await getMember(db, memberId);
    if (!member) return null;
    const [transactions, balance] = await Promise.all([
      listMemberTransactions(db, member.id),
      getMemberBalance(db, member.id), // the same SQL as the members list, so they always agree
    ]);
    return { member, transactions, balance };
  }, memberId ?? -1);

  return (
    <QueryState query={query} notFound="Το μέλος δεν βρέθηκε">
      {(data) => <MemberView {...data} reload={query.reload} />}
    </QueryState>
  );
}

function MemberView({ member, transactions, balance, reload }: MemberData & { reload: () => Promise<void> }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();
  const club = useClub();
  const styles = useStyles();
  const { colors } = useTheme();
  const [confirming, setConfirming] = useState(false); // deactivate / reactivate box

  const color = balanceColor(colors, balance);
  const active = member.active === 1;

  function sms() {
    if (!member?.phone) return;
    const text =
      balance > 0
        ? `Καλησπέρα, σας υπενθυμίζουμε ότι η οφειλή σας προς ${club.name.trim()} είναι ${euro(balance)}. Ευχαριστούμε!`
        : '';
    // iOS separates the body with "&", Android and browsers with "?"
    const sep = Platform.OS === 'ios' ? '&' : '?';
    open(`sms:${member.phone}${text ? `${sep}body=${encodeURIComponent(text)}` : ''}`);
  }

  // Opens the phone / SMS / email app; some devices (e.g. a PC without a mail app) have none
  function open(url: string) {
    Linking.openURL(url).catch(() => toast('Δεν βρέθηκε εφαρμογή για αυτή την ενέργεια σε αυτή τη συσκευή', 'error'));
  }

  async function toggleActive() {
    try {
      await setMemberActive(db, member.id, !active);
      setConfirming(false);
      toast(active ? 'Το μέλος απενεργοποιήθηκε' : 'Το μέλος ενεργοποιήθηκε ξανά');
      await reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  const newTransaction = (type: 'charge' | 'payment') =>
    router.push({ pathname: '/new-transaction', params: { memberId: String(member.id), type } });

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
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
        style={scrollerStyle}
        contentContainerStyle={listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            {!active ? (
              <Banner tone="warning" title="Ανενεργό μέλος">
                Δεν εμφανίζεται στη λίστα των ενεργών μελών.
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

              {(member.phone && CAN_CALL_AND_TEXT) || member.email ? (
                <View style={styles.contactRow}>
                  {/* On a computer only email is offered: it cannot call or send SMS */}
                  {member.phone && CAN_CALL_AND_TEXT ? (
                    <Contact icon="call" label="Κλήση" onPress={() => open(`tel:${member.phone}`)} />
                  ) : null}
                  {member.phone && CAN_CALL_AND_TEXT ? (
                    <Contact icon="sms" label={balance > 0 ? 'Υπενθύμιση' : 'SMS'} onPress={sms} />
                  ) : null}
                  {member.email ? (
                    <Contact icon="mail" label="Email" onPress={() => open(`mailto:${member.email}`)} />
                  ) : null}
                </View>
              ) : null}
            </Card>

            {active ? (
              <View style={styles.buttons}>
                <Button title="Χρέωση" icon="charge" variant="primary" onPress={() => newTransaction('charge')} style={styles.flex} />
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
          ]
            .filter(Boolean)
            .join('  ·  ');
          return (
            <ListRow
              icon={isCharge ? 'charge' : 'payment'}
              iconTone={cancelled ? 'muted' : isCharge ? 'primary' : 'success'}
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
                  {isCharge ? '+' : '−'} {euro(item.amount_cents)}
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
                    ? `Το μέλος «${member.name}» θα κρυφτεί από τη λίστα των ενεργών μελών. Οι κινήσεις και οι αποδείξεις του μένουν. Μπορείς να το επανενεργοποιήσεις όποτε θέλεις.` +
                      (balance > 0 ? `\n\nΠροσοχή: το μέλος χρωστάει ακόμα ${euro(balance)}.` : '')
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
                variant={active ? 'textDanger' : 'outlineSuccess'}
                small={active}
                style={active ? { alignSelf: 'center' } : undefined}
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
  balance: { ...type.display, ...type.amount },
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
