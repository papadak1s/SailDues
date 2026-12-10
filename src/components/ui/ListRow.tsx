import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { makeStyles, radius, spacing, type, useTheme } from '@/theme';
import Icon, { IconName } from './Icon';

type Props = {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconTone?: 'primary' | 'success' | 'danger' | 'muted'; // color of the icon and its square
  left?: ReactNode; // e.g. an avatar, instead of an icon
  right?: ReactNode; // e.g. an amount
  onPress?: () => void;
  muted?: boolean; // greyed out (inactive member, cancelled transaction)
  strike?: boolean; // line through the title
};

// A tappable row with optional icon, text on the left, something on the right and an arrow
export default function ListRow({ title, subtitle, icon, iconTone = 'primary', left, right, onPress, muted, strike }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const tone = {
    primary: { fg: colors.primary, bg: colors.primarySoft },
    success: { fg: colors.success, bg: colors.successSoft },
    danger: { fg: colors.danger, bg: colors.dangerSoft },
    muted: { fg: colors.textFaint, bg: colors.surfaceMuted },
  }[iconTone];

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.row, muted && styles.muted, pressed && styles.pressed]}
    >
      {left ??
        (icon ? (
          <View style={[styles.iconBox, { backgroundColor: tone.bg }]}>
            <Icon name={icon} size={20} color={tone.fg} />
          </View>
        ) : null)}
      <View style={styles.texts}>
        <Text style={[styles.title, muted && styles.titleMuted, strike && styles.strike]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {onPress ? <Icon name="chevron" size={20} color={colors.textFaint} /> : null}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: c.border,
  },
  muted: { backgroundColor: c.surfaceMuted },
  pressed: { opacity: 0.75 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.sm + 2,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1 },
  title: { ...type.body, fontWeight: '600', color: c.text },
  titleMuted: { color: c.textMuted },
  strike: { textDecorationLine: 'line-through' },
  subtitle: { ...type.caption, color: c.textMuted, marginTop: 2 },
}));
