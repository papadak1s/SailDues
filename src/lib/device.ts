import { Platform } from 'react-native';

// Can this device make phone calls and send SMS?
// Phones (the app, or a phone's browser) can. A computer's browser cannot: there the
// "tel:" and "sms:" links do nothing useful, so the app offers only email.
// A touch screen as the main pointer ("coarse") is how a phone or tablet browser is recognised.
export const CAN_CALL_AND_TEXT =
  Platform.OS !== 'web' || (typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches);
