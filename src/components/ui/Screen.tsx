import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { MAX_WIDTH, spacing, useTheme } from '../../theme';

type Props = { children: ReactNode; scroll?: boolean };

// The page around every screen: background color, padding, keyboard handling,
// and on a computer a centered column instead of full width.
export default function Screen({ children, scroll = true }: Props) {
  const { colors } = useTheme();
  const bg = { backgroundColor: colors.background };

  if (!scroll) {
    return (
      <View style={[styles.flex, bg]}>
        <View style={[styles.flex, styles.column]}>{children}</View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={[styles.flex, bg]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.column, styles.scrollContent]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// For screens with a FlatList: use as its contentContainerStyle
export const listContent = {
  width: '100%',
  maxWidth: MAX_WIDTH,
  alignSelf: 'center',
  paddingHorizontal: spacing.lg,
  paddingBottom: spacing.xxl,
} as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  scrollContent: { padding: spacing.lg, paddingBottom: 48 },
});
