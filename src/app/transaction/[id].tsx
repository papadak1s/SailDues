import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Text } from 'react-native';
import PasswordConfirm from '@/components/PasswordConfirm';
import Banner from '@/components/ui/Banner';
import { InfoRow } from '@/components/ui/bits';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import QueryState, { idParam } from '@/components/ui/QueryState';
import Screen from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { cancelBatch, cancelTransaction, getTransactionDetails, type TransactionDetails } from '@/db/queries';
import { useFocusQuery } from '@/hooks/useFocusQuery';
import { isoToGR, todayISO } from '@/lib/dates';
import { euro } from '@/lib/format';
import { makeStyles, spacing, type } from '@/theme';

export default function TransactionScreen() {
  const transactionId = idParam(useLocalSearchParams<{ id: string }>().id);
  const query = useFocusQuery(
    (db) => (transactionId === null ? Promise.resolve(null) : getTransactionDetails(db, transactionId)),
    transactionId ?? -1
  );
  return (
    <QueryState query={query} notFound="Η κίνηση δεν βρέθηκε">
      {(t) => <TransactionView t={t} reload={query.reload} />}
    </QueryState>
  );
}

function TransactionView({ t, reload }: { t: TransactionDetails; reload: () => Promise<void> }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const toast = useToast();
  const styles = useStyles();
  // Which confirmation box is open: this transaction only, or the whole bulk charge
  const [confirming, setConfirming] = useState<'one' | 'batch' | null>(null);

  const isCharge = t.type === 'charge';
  const cancelled = t.cancelled === 1;

  const inBatch = t.batch_id !== null && t.batch_active > 1;

  // Cancel = keep the transaction (and its receipt number) but stop counting it in the balance
  async function cancel(reason: string) {
    if (confirming === 'batch' && t.batch_id) {
      const n = await cancelBatch(db, t.batch_id, reason, todayISO());
      toast(`Ακυρώθηκαν ${n} χρεώσεις της μαζικής χρέωσης`);
    } else {
      await cancelTransaction(db, t.id, reason, todayISO());
      toast('Η κίνηση ακυρώθηκε');
    }
    setConfirming(null);
    await reload();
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
          {isCharge ? '+' : '−'} {euro(t.amount_cents)}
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
        {t.batch_id ? <InfoRow label="Μαζική χρέωση" value={`${t.batch_size} μέλη`} /> : null}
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
            title={confirming === 'batch' ? 'Ακύρωση μαζικής χρέωσης' : 'Ακύρωση κίνησης'}
            message={
              confirming === 'batch'
                ? `Θα ακυρωθούν και οι ${t.batch_active} χρεώσεις «${t.description ?? ''}» των ${euro(t.amount_cents)} σε όλα τα μέλη. Δεν σβήνονται, μένουν στο ιστορικό ως ακυρωμένες. Η ακύρωση δεν αναιρείται.`
                : `Η ${isCharge ? 'χρέωση' : 'πληρωμή'} των ${euro(t.amount_cents)} θα σημειωθεί ως ακυρωμένη και δεν θα μετράει στο υπόλοιπο. Δεν σβήνεται, ώστε να μένει το ιστορικό${t.receipt_no ? ' και η αρίθμηση των αποδείξεων' : ''}. Η ακύρωση δεν αναιρείται.`
            }
            confirmLabel={confirming === 'batch' ? `Ακύρωση ${t.batch_active} χρεώσεων` : 'Ακύρωση κίνησης'}
            onConfirm={cancel}
            onCancel={() => setConfirming(null)}
          />
        ) : (
          <>
            <Button
              title="Ακύρωση κίνησης"
              icon="cancel"
              variant="outlineDanger"
              onPress={() => setConfirming('one')}
              style={styles.button}
            />
            {inBatch ? (
              <Button
                title={`Ακύρωση όλης της μαζικής χρέωσης (${t.batch_active})`}
                icon="bulk"
                variant="outlineDanger"
                onPress={() => setConfirming('batch')}
                style={styles.buttonSmallGap}
              />
            ) : null}
          </>
        )
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  banner: { marginBottom: spacing.lg },
  amount: { ...type.display, ...type.amount, textAlign: 'center', marginBottom: spacing.md },
  charge: { color: c.danger },
  payment: { color: c.success },
  cancelled: { color: c.textFaint, textDecorationLine: 'line-through' },
  button: { marginTop: spacing.lg },
  buttonSmallGap: { marginTop: spacing.sm },
}));
