import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Db } from '@/db/queries';

export type Query<T> = {
  data: T | undefined; // undefined until the first load finishes
  error: Error | null;
  reload: () => Promise<void>;
};

// Loads data every time the screen is shown (e.g. coming back after a new payment),
// and keeps track of errors so the screen can show a message instead of spinning forever.
// `key` must change when the thing to load changes (e.g. the member id).
export function useFocusQuery<T>(load: (db: Db) => Promise<T>, key: string | number = ''): Query<T> {
  const db = useSQLiteContext();
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);

  // Always call the latest `load` without re-running the effect on every render
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const reload = useCallback(async () => {
    try {
      const result = await loadRef.current(db);
      setData(result);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
    // key is not used inside, but a new key means new data must be loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, key]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { data, error, reload };
}
