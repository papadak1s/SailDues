import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { ToastProvider } from '../components/ui/Toast';
import { initDb } from '../db/database';
import { AuthProvider, useAuth } from '../lib/auth';
import { useTheme } from '../theme';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="omilos.db" onInit={initDb}>
      <AuthProvider>
        <ToastProvider>
          <RootStack />
        </ToastProvider>
      </AuthProvider>
    </SQLiteProvider>
  );
}

function RootStack() {
  const { admin } = useAuth();
  const { colors, dark } = useTheme();
  const loggedIn = admin !== null;

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text, fontWeight: '600' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {/* Only visible to a logged-in administrator */}
        <Stack.Protected guard={loggedIn}>
          <Stack.Screen name="index" options={{ title: 'Μέλη' }} />
          <Stack.Screen name="new-member" options={{ title: 'Νέο μέλος' }} />
          <Stack.Screen name="member/[id]" options={{ title: 'Καρτέλα μέλους' }} />
          <Stack.Screen name="new-transaction" options={{ title: 'Νέα κίνηση' }} />
          <Stack.Screen name="receipt/[id]" options={{ title: 'Απόδειξη' }} />
          <Stack.Screen name="settings" options={{ title: 'Ρυθμίσεις' }} />
          <Stack.Screen name="pricing" options={{ title: 'Τιμοκατάλογος' }} />
          <Stack.Screen name="edit-member/[id]" options={{ title: 'Επεξεργασία μέλους' }} />
          <Stack.Screen name="transaction/[id]" options={{ title: 'Κίνηση' }} />
          <Stack.Screen name="change-password" options={{ title: 'Αλλαγή κωδικού' }} />
          <Stack.Screen name="bulk-charge" options={{ title: 'Μαζική χρέωση' }} />
          <Stack.Screen name="data" options={{ title: 'Δεδομένα' }} />
        </Stack.Protected>

        {/* Only visible when nobody is logged in */}
        <Stack.Protected guard={!loggedIn}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
