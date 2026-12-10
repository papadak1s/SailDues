import { DEFAULT_CLUB, type Club } from '@/config/club';
import { getClub } from '@/db/queries';
import { useFocusQuery } from './useFocusQuery';

// The club's details (name, address, ΑΦΜ...) as saved in Ρυθμίσεις > Στοιχεία ομίλου
export function useClub(): Club {
  const { data } = useFocusQuery(getClub);
  return data ?? DEFAULT_CLUB;
}
