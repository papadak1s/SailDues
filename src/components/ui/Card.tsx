import { ReactNode } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { makeStyles, radius, spacing } from '../../theme';

// A white (or dark) rounded box with a soft border
export default function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

const useStyles = makeStyles((c) => ({
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: c.border,
  },
}));
