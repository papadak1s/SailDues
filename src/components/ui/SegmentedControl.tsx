import { Pressable, Text, View } from 'react-native';
import { makeStyles, radius, spacing, type } from '../../theme';

type Option<K extends string> = { key: K; label: string; count?: number };

type Props<K extends string> = { options: Option<K>[]; value: K; onChange: (k: K) => void };

// A row of tabs where exactly one is selected (e.g. the member filters)
export default function SegmentedControl<K extends string>({ options, value, onChange }: Props<K>) {
  const styles = useStyles();
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.tab, selected && styles.tabSelected]}
          >
            <Text style={[styles.text, selected && styles.textSelected]} numberOfLines={1}>
              {o.label}
              {o.count !== undefined ? <Text style={styles.count}> {o.count}</Text> : null}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  track: {
    flexDirection: 'row',
    backgroundColor: c.surfaceMuted,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  tab: { flex: 1, borderRadius: radius.sm, paddingVertical: spacing.sm, alignItems: 'center' },
  tabSelected: {
    backgroundColor: c.surface,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  text: { ...type.caption, fontWeight: '600', color: c.textMuted },
  textSelected: { color: c.primary },
  count: { color: c.textFaint, fontWeight: '400' },
}));
