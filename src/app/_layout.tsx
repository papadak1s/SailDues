import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { initDb } from '../db/database';
import { AuthProvider, useAuth } from '../lib/auth';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="omilos.db" onInit={initDb}>
      <AuthProvider>
        <RootStack />
      </AuthProvider>
    </SQLiteProvider>
  );
}

function RootStack() {
  const { admin } = useAuth();
  const loggedIn = admin !== null;

  return (
    <Stack>
      {/* Only visible to a logged-in administrator */}
      <Stack.Protected guard={loggedIn}>
        <Stack.Screen name="index" options={{ title: 'Μέλη Ομίλου' }} />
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
  );
}
