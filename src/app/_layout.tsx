import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { initDb } from '../db/database';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="omilos.db" onInit={initDb}>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Μέλη Ομίλου' }} />
        <Stack.Screen name="new-member" options={{ title: 'Νέο μέλος' }} />
        <Stack.Screen name="member/[id]" options={{ title: 'Καρτέλα μέλους' }} />
        <Stack.Screen name="new-transaction" options={{ title: 'Νέα κίνηση' }} />
         <Stack.Screen name="receipt/[id]" options={{ title: 'Απόδειξη' }} />
      </Stack>
    </SQLiteProvider>
  );
}