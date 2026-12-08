import { Pressable, Text, View } from 'react-native';
import { todayGR } from '../../db/database';
import { formatDateInput } from '../../lib/format';
import { makeStyles, radius, spacing, type } from '../../theme';
import TextField from './TextField';

type Props = { value: string; onChange: (v: string) => void; label?: string; error?: string | null };

// Date box that adds the slashes by itself, with a "Σήμερα" shortcut
export default function DateField({ value, onChange, label = 'Ημερομηνία', error }: Props) {
  const styles = useStyles();
  const today = todayGR();
  return (
    <View>
      <TextField
        label={label}
        value={value}
        onChangeText={(v) => onChange(formatDateInput(v))}
        keyboardType="number-pad"
        placeholder="ΗΗ/ΜΜ/ΕΕΕΕ"
        maxLength={10}
        error={error}
        hint="Μορφή ΗΗ/ΜΜ/ΕΕΕΕ"
      />
      {value !== today ? (
        <Pressable style={styles.chip} onPress={() => onChange(today)}>
          <Text style={styles.chipText}>Σήμερα</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  chip: {
    position: 'absolute',
    right: 8,
    top: 36,
    backgroundColor: c.primarySoft,
    borderRadius: radius.pill,
    paddingVertical: 4,
    paddingHorizontal: spacing.md,
  },
  chipText: { ...type.caption, color: c.primary, fontWeight: '600' },
}));
