// Club details printed on receipts and used in SMS reminders.
// These are only the starting (demo) values: the club changes them in the app from
// Ρυθμίσεις > Στοιχεία ομίλου, and they are saved in the database.
export type Club = {
  name: string;
  address: string;
  afm: string;
  doy: string;
  phone: string;
  email: string;
};

export const DEFAULT_CLUB: Club = {
  name: 'ΙΣΤΙΟΠΛΟΪΚΟΣ ΟΜΙΛΟΣ DEMO',
  address: 'Παραλιακή 1, Πόλη, 00000',
  afm: '000000000',
  doy: 'ΔΟΥ Demo',
  phone: '2100000000',
  email: 'info@example.com',
};
