import { ErrorBoundaryProps } from 'expo-router';
import { Platform, ScrollView, Text, View } from 'react-native';
import { makeStyles, spacing, type, useTheme } from '@/theme';
import Button from './ui/Button';
import Icon from './ui/Icon';

// Shown instead of a white screen when a screen crashes while drawing
export function CrashScreen({ error, retry }: ErrorBoundaryProps) {
  return (
    <Message
      title="Κάτι πήγε στραβά"
      text="Η οθόνη αντιμετώπισε ένα απρόσμενο σφάλμα. Τα δεδομένα σου δεν επηρεάστηκαν."
      detail={error.message}
      actionLabel="Δοκίμασε ξανά"
      onAction={retry}
    />
  );
}

// Shown when the database cannot be opened
export function DatabaseErrorScreen({ error }: { error: Error }) {
  // On the web the database can be open in only one tab at a time
  const otherTab = Platform.OS === 'web' && /Access Handle|createSyncAccessHandle|NoModificationAllowed|locked/i.test(error.message);
  return (
    <Message
      title={otherTab ? 'Η εφαρμογή είναι ανοιχτή σε άλλη καρτέλα' : 'Δεν ήταν δυνατό το άνοιγμα των δεδομένων'}
      text={
        otherTab
          ? 'Η εφαρμογή μπορεί να είναι ανοιχτή σε μία καρτέλα κάθε φορά. Κλείσε την άλλη καρτέλα και πάτησε «Ανανέωση».'
          : 'Δοκίμασε να κλείσεις και να ανοίξεις ξανά την εφαρμογή.'
      }
      detail={otherTab ? undefined : error.message}
      actionLabel={Platform.OS === 'web' ? 'Ανανέωση' : undefined}
      onAction={Platform.OS === 'web' ? () => window.location.reload() : undefined}
    />
  );
}

function Message(props: { title: string; text: string; detail?: string; actionLabel?: string; onAction?: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.circle}>
        <Icon name="warning" size={34} color={colors.danger} />
      </View>
      <Text style={styles.title}>{props.title}</Text>
      <Text style={styles.text}>{props.text}</Text>
      {props.detail ? <Text style={styles.detail}>{props.detail}</Text> : null}
      {props.actionLabel && props.onAction ? (
        <Button title={props.actionLabel} icon="refresh" onPress={props.onAction} style={styles.button} />
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  page: { flex: 1, backgroundColor: c.background },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
  circle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: c.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: { ...type.title, color: c.text, textAlign: 'center' },
  text: { ...type.body, color: c.textMuted, textAlign: 'center', maxWidth: 440 },
  detail: { ...type.caption, color: c.textFaint, textAlign: 'center', maxWidth: 440 },
  button: { marginTop: spacing.lg, minWidth: 200 },
}));
