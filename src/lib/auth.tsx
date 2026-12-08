import * as Crypto from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, ReactNode, useContext, useState } from 'react';

export type Admin = { id: number; username: string };

type AuthContextValue = {
  admin: Admin | null; // null = nobody logged in
  login: (username: string, password: string) => Promise<boolean>;
  verifyPassword: (password: string) => Promise<boolean>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Passwords are never stored as-is: only a hash of (random salt + password)
async function hashPassword(password: string, salt: string) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [admin, setAdmin] = useState<Admin | null>(null);

  async function login(username: string, password: string) {
    const row = await db.getFirstAsync<{ id: number; username: string; password_hash: string; salt: string }>(
      'SELECT id, username, password_hash, salt FROM admins WHERE username = ?',
      username.trim()
    );
    if (!row) return false;
    const hash = await hashPassword(password, row.salt);
    if (hash !== row.password_hash) return false;
    setAdmin({ id: row.id, username: row.username });
    return true;
  }

  // Checks the password of the admin who is ALREADY logged in (e.g. before adding a member)
  async function verifyPassword(password: string) {
    if (!admin) return false;
    const row = await db.getFirstAsync<{ password_hash: string; salt: string }>(
      'SELECT password_hash, salt FROM admins WHERE id = ?',
      admin.id
    );
    if (!row) return false;
    const hash = await hashPassword(password, row.salt);
    return hash === row.password_hash;
  }

  function logout() {
    setAdmin(null);
  }

  return <AuthContext.Provider value={{ admin, login, verifyPassword, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
