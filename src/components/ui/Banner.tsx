import { ReactNode } from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { makeStyles, radius, spacing, type, useTheme } from '../../theme';
import Icon from './Icon';

type Tone = 'info' | 'warning' | 'danger' | 'success';

type Props = { tone?: Tone; title?: string; children?: ReactNode; style?: StyleProp<ViewStyle> };

// A colored message box (information, warning, error, success)
export default function Banner({ tone = 'info', title, children, style }: Props) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const t = {
    info: { bg: c.primarySoft, fg: c.primary, icon: 'info' as const },
    warning: { bg: c.warningSoft, fg: c.warning, icon: 'warning' as const },
    danger: { bg: c.dangerSoft, fg: c.danger, icon: 'error' as const },
    success: { bg: c.successSoft, fg: c.success, icon: 'check' as const },
  }[tone];

  return (
    <View style={[styles.box, { backgroundColor: t.bg, borderColor: t.fg }, style]}>
      <Icon name={t.icon} size={20} color={t.fg} />
      <View style={styles.texts}>
        {title ? <Text style={[styles.title, { color: t.fg }]}>{title}</Text> : null}
        {typeof children === 'string' ? <Text style={styles.text}>{children}</Text> : children}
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
    borderWidth: 1,
    borderLeftWidth: 4,
  },
  texts: { flex: 1 },
  title: { ...type.body, fontWeight: '700', marginBottom: 2 },
  text: { ...type.caption, color: c.text },
}));
