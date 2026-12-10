import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Colors, radius, spacing, type, useTheme } from '@/theme';
import Icon, { IconName } from './Icon';

type Variant =
  | 'primary'
  | 'danger'
  | 'success'
  | 'outline'
  | 'outlineDanger'
  | 'outlineSuccess'
  | 'secondary'
  | 'textDanger'; // no box: for rare destructive actions that should not draw attention

type Props = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean; // shows a spinner and blocks a second press
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};

// The colors of each kind of button: background, border, text
function look(c: Colors, v: Variant) {
  switch (v) {
    case 'primary':
      return { bg: c.primary, border: c.primary, fg: c.onPrimary };
    case 'danger':
      return { bg: c.danger, border: c.danger, fg: c.onDanger };
    case 'success':
      return { bg: c.success, border: c.success, fg: c.onSuccess };
    case 'outline':
      return { bg: 'transparent', border: c.primary, fg: c.primary };
    case 'outlineDanger':
      return { bg: 'transparent', border: c.danger, fg: c.danger };
    case 'outlineSuccess':
      return { bg: 'transparent', border: c.success, fg: c.success };
    case 'secondary':
      return { bg: c.surfaceMuted, border: c.surfaceMuted, fg: c.text };
    case 'textDanger':
      return { bg: 'transparent', border: 'transparent', fg: c.danger };
  }
}

export default function Button({ title, onPress, variant = 'primary', icon, loading, disabled, small, style }: Props) {
  const { colors } = useTheme();
  const l = look(colors, variant);
  const off = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        small ? styles.small : styles.normal,
        { backgroundColor: l.bg, borderColor: l.border },
        pressed && styles.pressed,
        off && styles.off,
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={l.fg} />
        ) : icon ? (
          <Icon name={icon} size={small ? 16 : 20} color={l.fg} />
        ) : null}
        <Text style={[small ? styles.textSmall : styles.text, { color: l.fg }]} numberOfLines={1}>
          {title}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  normal: { paddingVertical: 14, paddingHorizontal: spacing.lg, minHeight: 52 },
  small: { paddingVertical: 8, paddingHorizontal: spacing.md, minHeight: 38 },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { ...type.body, fontWeight: '700' },
  textSmall: { ...type.caption, fontWeight: '600' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  off: { opacity: 0.55 },
});
