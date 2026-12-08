import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '../../theme';

// Full-screen spinner while a screen loads its data
export default function Loading() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}
