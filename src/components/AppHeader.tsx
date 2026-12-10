import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { makeStyles, MAX_WIDTH, spacing, type, useTheme } from '@/theme';
import Icon from './ui/Icon';

// The parts of the navigator's header props we use
type Props = {
  back?: { title: string | undefined };
  options: { title?: string; headerRight?: (p: { tintColor?: string; canGoBack: boolean }) => ReactNode };
  route: { name: string };
  navigation: { goBack: () => void };
  width?: number; // width of the content column to line up with (default: the normal column)
};

// Web header: the back arrow, title and buttons line up with the centered content column,
// instead of sitting at the far edges of a wide browser window.
export default function AppHeader({ back, options, route, navigation, width = MAX_WIDTH }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.bar}>
      <View style={[styles.inner, { maxWidth: width }]}>
        {back ? (
          <Pressable
            onPress={navigation.goBack}
            accessibilityRole="button"
            accessibilityLabel="Πίσω"
            hitSlop={8}
            style={styles.back}
          >
            <Icon name="back" size={22} color={colors.primary} />
          </Pressable>
        ) : null}
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
          {options.title ?? route.name}
        </Text>
        <View>{options.headerRight?.({ tintColor: colors.primary, canGoBack: !!back })}</View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  bar: { backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border },
  inner: {
    width: '100%',
    alignSelf: 'center',
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  back: { marginLeft: -6, padding: 6, borderRadius: 999 },
  title: { ...type.heading, color: c.text, flex: 1 },
}));
