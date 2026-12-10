// Small building blocks used on several screens
import { Pressable, Text, View } from 'react-native';
import { initials, upperNoAccents } from '@/lib/format';
import { makeStyles, radius, spacing, type, useTheme } from '@/theme';
import Icon, { IconName } from './Icon';

// Round badge with the member's initials
export function Avatar({ name, muted, size = 40 }: { name: string; muted?: boolean; size?: number }) {
  const styles = useStyles();
  return (
    // Decorative: the name is read next to it, so screen readers skip the initials
    <View
      aria-hidden
      style={[styles.avatar, muted && styles.avatarMuted, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Text style={[styles.avatarText, muted && styles.avatarTextMuted, { fontSize: size * 0.38 }]}>
        {initials(name)}
      </Text>
    </View>
  );
}

// The app logo: a sail in a rounded square, with the app name
export function Logo({ size = 64, showName = true }: { size?: number; showName?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.logoWrap}>
      <View style={[styles.logoBox, { width: size, height: size, borderRadius: size * 0.28 }]}>
        <Icon name="sail" size={size * 0.62} color={colors.onPrimary} />
      </View>
      {showName ? <Text style={styles.logoName}>SailDues</Text> : null}
    </View>
  );
}

// Small grey heading above a group of rows
export function SectionTitle({ children }: { children: string }) {
  const styles = useStyles();
  return <Text style={styles.section}>{upperNoAccents(children)}</Text>;
}

// Selectable option with a radio mark (plans, charge types)
export function OptionRow({
  label,
  right,
  selected,
  onPress,
}: {
  label: string;
  right?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}
    >
      <View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.dot} /> : null}</View>
      <Text style={styles.optionLabel}>{label}</Text>
      {right ? <Text style={styles.optionRight}>{right}</Text> : null}
    </Pressable>
  );
}

// Round icon button for the top bar (settings, edit)
export function HeaderButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
    >
      <Icon name={icon} size={22} color={colors.primary} />
    </Pressable>
  );
}

// "Label ...... value" line, for details and receipts
export function InfoRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.info}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, strong && styles.infoStrong]}>{value}</Text>
    </View>
  );
}

// Small colored label, e.g. "ΑΚΥΡΩΜΕΝΗ" or "Ανενεργό"
export function Tag({ text, tone = 'muted' }: { text: string; tone?: 'muted' | 'danger' | 'success' }) {
  const styles = useStyles();
  const { colors: c } = useTheme();
  const t = {
    muted: { bg: c.surfaceMuted, fg: c.textMuted },
    danger: { bg: c.dangerSoft, fg: c.danger },
    success: { bg: c.successSoft, fg: c.success },
  }[tone];
  return (
    <View style={[styles.tag, { backgroundColor: t.bg }]}>
      <Text style={[styles.tagText, { color: t.fg }]}>{text}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  avatar: { backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
  avatarMuted: { backgroundColor: c.border },
  avatarText: { color: c.primary, fontWeight: '700' },
  avatarTextMuted: { color: c.textMuted },

  logoWrap: { alignItems: 'center', gap: spacing.sm },
  logoBox: { backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  logoName: { ...type.title, color: c.text },

  section: {
    ...type.caption,
    fontWeight: '700',
    color: c.textMuted,
    letterSpacing: 0.6,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },

  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: spacing.sm,
    borderWidth: 1.5,
    borderColor: c.border,
  },
  optionSelected: { borderColor: c.primary, backgroundColor: c.primarySoft },
  pressed: { opacity: 0.75 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: c.textFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: c.primary },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary },
  optionLabel: { ...type.body, flex: 1, color: c.text },
  optionRight: { ...type.body, ...type.amount, color: c.text },

  headerButton: { padding: 6, borderRadius: radius.pill },

  info: { flexDirection: 'row', paddingVertical: 10, borderTopWidth: 1, borderTopColor: c.border, gap: spacing.md },
  infoLabel: { ...type.caption, width: 130, color: c.textMuted, paddingTop: 1 },
  infoValue: { ...type.body, flex: 1, color: c.text },
  infoStrong: { fontWeight: '700' },

  tag: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, marginTop: 4 },
  tagText: { ...type.small, fontWeight: '700', letterSpacing: 0.4 },
}));
