import { StyleSheet, View } from 'react-native';

// A round selection mark: empty circle, or circle with a dot when selected
export default function RadioCircle({ selected }: { selected: boolean }) {
  return <View style={styles.radio}>{selected ? <View style={styles.dot} /> : null}</View>;
}

const styles = StyleSheet.create({
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#0d47a1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#0d47a1' },
});
