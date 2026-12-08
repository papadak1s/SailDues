import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import PasswordConfirm from '../../components/PasswordConfirm';
import Banner from '../../components/ui/Banner';
import { InfoRow } from '../../components/ui/bits';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Loading from '../../components/ui/Loading';
import Screen from '../../components/ui/Screen';
import { useToast } from '../../components/ui/Toast';
import { euro, grToISO, isoToGR, todayGR, Transaction } from '../../db/database';
import { makeStyles, spacing, type } from '../../theme';

type Row = Transaction & { member_name: string; created_by_name: string | null; plan_name: string | null };

export default function TransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();
  const styles = useStyles();
  const [t, setT] = useState<Row | null>(null);
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    setT(
      await db.getFirstAsync<Row>(
        `SELECT t.*, m.name AS member_name, a.username AS created_by_name, p.name AS plan_name
           FROM transactions t
           JOIN members m ON m.id = t.member_id
           LEFT JOIN admins a ON a.id = t.created_by
           LEFT JOIN plans p ON p.id = t.plan_id
          WHERE t.id = ?`,
        Number(id)
      )
    );
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!t) return <Loading />;

  const isCharge = t.type === 'charge';
  const cancelled = t.cancelled === 1;

  // Cancel = keep the transaction (and its receipt number) but stop counting it in the balance
  async function cancel(reason: string) {
    await db.runAsync(
      'UPDATE transactions SET cancelled = 1, cancel_reason = ?, cancelled_at = ? WHERE id = ?',
      reason,
      grToISO(todayGR()),
      t!.id
    );
    setConfirming(false);
    toast('Η κίνηση ακυρώθηκε');
    await load();
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: isCharge ? 'Χρέωση' : 'Πληρωμή' }} />

      {cancelled ? (
        <Banner tone="danger" title="Ακυρωμένη κίνηση" style={styles.banner}>
          {`Ακυρώθηκε στις ${t.cancelled_at ? isoToGR(t.cancelled_at) : '-'}. Λόγος: ${t.cancel_reason || '-'}\nΔεν μετράει στο υπόλοιπο του μέλους.`}
        </Banner>
      ) : null}

      <Card>
        <Text style={[styles.amount, isCharge ? styles.charge : styles.payment, cancelled && styles.cancelled]}>
          {isCharge ? '+' : '−'} {euro(t.amount)}
        </Text>
        <InfoRow label="Μέλος" value={t.member_name} strong />
        <InfoRow
          label="Είδος"
          value={isCharge ? (t.plan_name ? `Χρέωση · ${t.plan_name}` : 'Έκτακτη χρέωση') : 'Πληρωμή'}
        />
        <InfoRow label="Ημερομηνία" value={isoToGR(t.date)} />
        <InfoRow label="Αιτιολογία" value={t.description || '-'} />
        {t.receipt_no ? <InfoRow label="Απόδειξη" value={`#${t.receipt_no}`} /> : null}
        <InfoRow label="Καταχωρήθηκε από" value={t.created_by_name || '-'} />
      </Card>

      {!isCharge ? (
        <Button
          title="Προβολή απόδειξης"
          icon="receipt"
          onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: String(t.id) } })}
          style={styles.button}
        />
      ) : null}

      {!cancelled ? (
        confirming ? (
          <PasswordConfirm
            danger
            askReason
            title="Ακύρωση κίνησης"
            message={`Η ${isCharge ? 'χρέωση' : 'πληρωμή'} των ${euro(t.amount)} θα σημειωθεί ως ακυρωμένη και δεν θα μετράει στο υπόλοιπο. Δεν σβήνεται, ώστε να μένει το ιστορικό${t.receipt_no ? ' και η αρίθμηση των αποδείξεων' : ''}. Η ακύρωση δεν αναιρείται.`}
            confirmLabel="Ακύρωση κίνησης"
            onConfirm={cancel}
            onCancel={() => setConfirming(false)}
          />
        ) : (
          <Button
            title="Ακύρωση κίνησης"
            icon="cancel"
            variant="outlineDanger"
            onPress={() => setConfirming(true)}
            style={styles.button}
          />
        )
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  banner: { marginBottom: spacing.lg },
  amount: { ...type.amount, fontSize: 34, textAlign: 'center', marginBottom: spacing.md },
  charge: { color: c.danger },
  payment: { color: c.success },
  cancelled: { color: c.textFaint, textDecorationLine: 'line-through' },
  button: { marginTop: spacing.lg },
}));
