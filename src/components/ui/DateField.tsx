import { Pressable, StyleProp, Text, ViewStyle } from 'react-native';
import { todayGR } from '@/lib/dates';
import { formatDateInput } from '@/lib/format';
import { makeStyles, radius, spacing, type } from '@/theme';
import TextField from './TextField';

type Props = {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  error?: string | null;
  containerStyle?: StyleProp<ViewStyle>;
};

// Date box that adds the slashes by itself, with a "Σήμερα" shortcut inside it
export default function DateField({ value, onChange, label = 'Ημερομηνία', error, containerStyle }: Props) {
  const styles = useStyles();
  const today = todayGR();
  return (
    <TextField
      label={label}
      value={value}
      onChangeText={(v) => onChange(formatDateInput(v))}
      keyboardType="number-pad"
      placeholder="ΗΗ/ΜΜ/ΕΕΕΕ"
      maxLength={10}
      error={error}
      containerStyle={containerStyle}
      accessory={
        value !== today ? (
          <Pressable
            style={styles.chip}
            onPress={() => onChange(today)}
            accessibilityRole="button"
            accessibilityLabel={`Σημερινή ημερομηνία, ${today}`}
          >
            <Text style={styles.chipText}>Σήμερα</Text>
          </Pressable>
        ) : null
      }
    />
  );
}

const useStyles = makeStyles((c) => ({
  chip: {
    backgroundColor: c.primarySoft,
    borderRadius: radius.pill,
    paddingVertical: 4,
    paddingHorizontal: spacing.md,
  },
  chipText: { ...type.caption, color: c.primary, fontWeight: '600' },
}));
