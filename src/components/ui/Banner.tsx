import { ReactNode } from 'react';
import { Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { makeStyles, radius, spacing, type, useTheme } from '@/theme';
import Icon from './Icon';

type Tone = 'info' | 'warning' | 'danger' | 'success';

type Props = {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  action?: { label: string; onPress: () => void }; // a link under the text, e.g. "Αλλαγή κωδικού"
  style?: StyleProp<ViewStyle>;
};

// A colored message box (information, warning, error, success)
export default function Banner({ tone = 'info', title, children, action, style }: Props) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const t = {
    info: { bg: c.primarySoft, fg: c.primary, icon: 'info' as const },
    warning: { bg: c.warningSoft, fg: c.warning, icon: 'warning' as const },
    danger: { bg: c.dangerSoft, fg: c.danger, icon: 'error' as const },
    success: { bg: c.successSoft, fg: c.success, icon: 'check' as const },
  }[tone];

  return (
    <View
      style={[styles.box, { backgroundColor: t.bg }, style]}
      // Errors and warnings are read out by screen readers when they appear
      accessibilityRole={tone === 'danger' || tone === 'warning' ? 'alert' : undefined}
      accessibilityLiveRegion={tone === 'danger' ? 'assertive' : 'polite'}
    >
      <Icon name={t.icon} size={20} color={t.fg} />
      <View style={styles.texts}>
        {title ? <Text style={[styles.title, { color: t.fg }]}>{title}</Text> : null}
        {typeof children === 'string' ? <Text style={styles.text}>{children}</Text> : children}
        {action ? (
          <Pressable onPress={action.onPress} accessibilityRole="button" hitSlop={6} style={styles.action}>
            <Text style={[styles.actionText, { color: t.fg }]}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  box: {
    flexDirection: 'row',
    gap: spacing.md,
    borderRadius: radius.md,
    padding: 14,
  },
  texts: { flex: 1 },
  title: { ...type.body, fontWeight: '700', marginBottom: 2 },
  text: { ...type.caption, color: c.text, lineHeight: 19 },
  action: { alignSelf: 'flex-start', marginTop: spacing.sm },
  actionText: { ...type.caption, fontWeight: '700', textDecorationLine: 'underline' },
}));
