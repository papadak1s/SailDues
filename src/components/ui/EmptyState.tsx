import { Text, View } from 'react-native';
import { makeStyles, spacing, type, useTheme } from '../../theme';
import Button from './Button';
import Icon, { IconName } from './Icon';

type Props = {
  icon: IconName;
  title: string;
  text?: string;
  actionLabel?: string;
  onAction?: () => void;
};

// What a list shows when it has nothing in it
export default function EmptyState({ icon, title, text, actionLabel, onAction }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.box}>
      <View style={styles.circle}>
        <Icon name={icon} size={34} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {text ? <Text style={styles.text}>{text}</Text> : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} small variant="outline" style={styles.button} />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  box: { alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.xl },
  circle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { ...type.heading, color: c.text, textAlign: 'center' },
  text: { ...type.caption, color: c.textMuted, textAlign: 'center', marginTop: spacing.xs },
  button: { marginTop: spacing.lg },
}));
