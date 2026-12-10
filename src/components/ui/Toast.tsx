import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, radius, spacing, type, useTheme } from '@/theme';
import Icon from './Icon';

// Distance from the bottom edge: above the bottom button bar (e.g. "Νέο μέλος", 76px tall),
// so the message never covers the button the user may want to press next
const TOAST_OFFSET = 92;

type Toast = { id: number; message: string; tone: 'success' | 'error' };

const ToastContext = createContext<(message: string, tone?: Toast['tone']) => void>(() => {});

// A short message at the bottom of the screen that disappears by itself, e.g. "Αποθηκεύτηκε".
// Usage: const toast = useToast(); toast('Η πληρωμή καταχωρήθηκε');
export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const nextId = useRef(1);

  const show = useCallback((message: string, tone: Toast['tone'] = 'success') => {
    setToast({ id: nextId.current++, message, tone });
  }, []);
  // Stable, so the animation does not restart when the screen behind it re-renders
  const hide = useCallback(() => setToast(null), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast ? <ToastView key={toast.id} toast={toast} onDone={hide} /> : null}
    </ToastContext.Provider>
  );
}

function ToastView({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [anim] = useState(() => new Animated.Value(0)); // animation value 0 = hidden, 1 = shown

  useEffect(() => {
    // fade in, wait, fade out
    const a = Animated.sequence([
      Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' }),
      Animated.delay(2200),
      Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: Platform.OS !== 'web' }),
    ]);
    a.start(({ finished }) => finished && onDone());
    return () => a.stop();
  }, [anim, onDone]);

  const color = toast.tone === 'success' ? colors.success : colors.danger;

  return (
    <View pointerEvents="none" style={[styles.wrap, { bottom: insets.bottom + TOAST_OFFSET }]}>
      <Animated.View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.toast,
          {
            opacity: anim,
            transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
          },
        ]}
      >
        <Icon name={toast.tone === 'success' ? 'check' : 'error'} size={20} color={color} />
        <Text style={styles.text}>{toast.message}</Text>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.lg },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: 520,
    backgroundColor: c.surface,
    borderRadius: radius.pill,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: c.border,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: { ...type.body, color: c.text, fontWeight: '600' },
}));
