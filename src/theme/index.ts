// One place for every color, size and font style in the app.
// Screens read them with useTheme(), so light and dark mode switch automatically.
import { useMemo } from 'react';
import { StyleSheet, TextStyle, useColorScheme } from 'react-native';

const light = {
  primary: '#0b4f8a', // deep sea blue
  primaryPressed: '#093f6e',
  primarySoft: '#e6f0f9',
  onPrimary: '#ffffff',
  onPrimaryMuted: '#bcd6ee',
  hero: '#0b4f8a', // login background and totals card
  onHero: '#ffffff',
  onHeroMuted: '#bcd6ee',

  background: '#f3f5f8',
  surface: '#ffffff',
  surfaceMuted: '#eef1f5',
  border: '#dde3ea',

  text: '#14202b',
  textMuted: '#5b6b7a',
  textFaint: '#8d99a6',

  danger: '#c0392b',
  dangerSoft: '#fdecea',
  success: '#1e8449',
  successSoft: '#e7f5ec',
  warning: '#b9600b',
  warningSoft: '#fff4e5',
};

const dark: typeof light = {
  primary: '#5aa4e6',
  primaryPressed: '#3f8fd6',
  primarySoft: '#14304a',
  onPrimary: '#0b1620',
  onPrimaryMuted: '#25496b',
  hero: '#0f3457',
  onHero: '#ffffff',
  onHeroMuted: '#8fb3d6',

  background: '#0e141b',
  surface: '#17202a',
  surfaceMuted: '#1f2a36',
  border: '#2a3746',

  text: '#e8eef4',
  textMuted: '#a3b1bf',
  textFaint: '#71808f',

  danger: '#ef6f60',
  dangerSoft: '#3a1d1a',
  success: '#4cc47f',
  successSoft: '#163024',
  warning: '#f0a24a',
  warningSoft: '#3a2a14',
};

export type Colors = typeof light;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };

// Four text sizes for the whole app. Amounts use tabular numbers so digits line up in lists.
export const type = {
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.2 },
  heading: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400' },
  caption: { fontSize: 13, fontWeight: '400' },
  amount: { fontWeight: '700', fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

// The widest the content gets on a computer screen, so forms don't stretch across a monitor
export const MAX_WIDTH = 640;

export function useTheme() {
  const scheme = useColorScheme();
  const dark_ = scheme === 'dark';
  return { colors: dark_ ? dark : light, dark: dark_ };
}

type Styles = Parameters<typeof StyleSheet.create>[0];

// Builds a StyleSheet from the current colors:
//   const useStyles = makeStyles((c) => ({ box: { backgroundColor: c.surface } }));
//   const styles = useStyles();
export function makeStyles<S extends Styles>(factory: (c: Colors) => S & Styles) {
  return function useStyles() {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)), [colors]);
  };
}

// Color for a balance: owes = red, credit = green, settled = grey
export function balanceColor(c: Colors, balance: number) {
  if (balance > 0) return c.danger;
  if (balance < 0) return c.success;
  return c.textMuted;
}

export function balanceLabel(balance: number) {
  if (balance > 0) return 'Χρωστάει';
  if (balance < 0) return 'Πίστωση';
  return 'Εξοφλημένο';
}
