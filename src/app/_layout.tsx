import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { CrashScreen, DatabaseErrorScreen } from '@/components/ErrorScreens';
import AppHeader from '@/components/AppHeader';
import WebStyles from '@/components/WebStyles';
import { ToastProvider } from '@/components/ui/Toast';
import { initDb } from '@/db/migrations';
import { AuthProvider, useAuth } from '@/lib/auth';
import { useTheme } from '@/theme';

// The database file on the phone (or in the browser's storage)
// (the name is from the first version of the app; changing it would lose existing data)
const DATABASE_NAME = 'omilos.db';

// If any screen crashes while drawing, expo-router shows this instead of a white screen
export const ErrorBoundary = CrashScreen;

export default function RootLayout() {
  const [dbError, setDbError] = useState<Error | null>(null);
  // The provider reports the error while it is drawing; save it right after, not during, that
  const onDbError = useCallback((e: Error) => {
    setTimeout(() => setDbError(e), 0);
  }, []);
  if (dbError) return <DatabaseErrorScreen error={dbError} />;

  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDb} onError={onDbError}>
      <AuthProvider>
        <ToastProvider>
          <RootStack />
        </ToastProvider>
      </AuthProvider>
    </SQLiteProvider>
  );
}

function RootStack() {
  const { admin, mustChangePassword } = useAuth();
  const { colors, dark } = useTheme();
  const loggedIn = admin !== null;

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <WebStyles />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text, fontWeight: '600' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
          // On the web, a header aligned with the centered content column
          header: Platform.OS === 'web' ? (props) => <AppHeader {...props} /> : undefined,
        }}
      >
        {/* Only visible to a logged-in administrator (who has already replaced a public default password) */}
        <Stack.Protected guard={loggedIn && !mustChangePassword}>
          <Stack.Screen name="index" options={{ title: 'Μέλη' }} />
          <Stack.Screen name="new-member" options={{ title: 'Νέο μέλος' }} />
          <Stack.Screen name="member/[id]" options={{ title: 'Καρτέλα μέλους' }} />
          <Stack.Screen name="new-transaction" options={{ title: 'Νέα κίνηση' }} />
          <Stack.Screen name="receipt/[id]" options={{ title: 'Απόδειξη' }} />
          <Stack.Screen name="settings" options={{ title: 'Ρυθμίσεις' }} />
          <Stack.Screen name="pricing" options={{ title: 'Τιμοκατάλογος' }} />
          <Stack.Screen name="edit-member/[id]" options={{ title: 'Επεξεργασία μέλους' }} />
          <Stack.Screen name="transaction/[id]" options={{ title: 'Κίνηση' }} />
          <Stack.Screen name="bulk-charge" options={{ title: 'Μαζική χρέωση' }} />
          <Stack.Screen name="data" options={{ title: 'Δεδομένα' }} />
          <Stack.Screen name="club" options={{ title: 'Στοιχεία ομίλου' }} />
          <Stack.Screen name="account" options={{ title: 'Λογαριασμός διαχειριστή' }} />
        </Stack.Protected>

        {/* Logged in: also the only screen while a new password must be chosen */}
        <Stack.Protected guard={loggedIn}>
          <Stack.Screen
            name="change-password"
            options={{ title: mustChangePassword ? 'Νέος κωδικός' : 'Αλλαγή κωδικού' }}
          />
        </Stack.Protected>

        {/* Only visible when nobody is logged in */}
        <Stack.Protected guard={!loggedIn}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
