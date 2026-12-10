import { useRouter } from 'expo-router';
import { ReactNode } from 'react';
import { View } from 'react-native';
import type { Query } from '@/hooks/useFocusQuery';
import { useTheme } from '@/theme';
import EmptyState from './EmptyState';
import Loading from './Loading';

type Props<T> = {
  query: Query<T | null>;
  notFound: string; // e.g. "Το μέλος δεν βρέθηκε."
  children: (data: T) => ReactNode;
};

// Shows a spinner while loading, a message if the record does not exist or the database failed,
// and the screen itself (children) when the data is ready.
export default function QueryState<T>({ query, notFound, children }: Props<T>) {
  const router = useRouter();
  const { colors } = useTheme();

  if (query.error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
        <EmptyState
          icon="error"
          title="Δεν ήταν δυνατή η φόρτωση"
          text={query.error.message}
          actionLabel="Δοκίμασε ξανά"
          onAction={query.reload}
        />
      </View>
    );
  }
  if (query.data === undefined) return <Loading />;
  if (query.data === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
        <EmptyState
          icon="search"
          title={notFound}
          text="Μπορεί να διαγράφηκε ή ο σύνδεσμος να είναι λάθος."
          actionLabel="Πίσω"
          onAction={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </View>
    );
  }
  return <>{children(query.data)}</>;
}

// Route params are strings: "12" -> 12, anything else -> null (shown as "not found")
export function idParam(raw: string | string[] | undefined): number | null {
  const s = Array.isArray(raw) ? raw[0] : raw;
  return s && /^\d+$/.test(s) ? Number(s) : null;
}
