import * as Crypto from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, ReactNode, useContext, useState } from 'react';
import { DEFAULT_PASSWORD_HASH } from '../db/database';

export type Admin = { id: number; username: string };

type AuthContextValue = {
  admin: Admin | null; // null = nobody logged in
  login: (username: string, password: string) => Promise<boolean>;
  verifyPassword: (password: string) => Promise<boolean>;
  changePassword: (current: string, next: string) => Promise<boolean>;
  usesDefaultPassword: () => Promise<boolean>;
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

  // Sets a new password, with a new random salt. Returns false if the current password is wrong.
  async function changePassword(current: string, next: string) {
    if (!admin || !(await verifyPassword(current))) return false;
    const salt = Crypto.randomUUID();
    const hash = await hashPassword(next, salt);
    await db.runAsync('UPDATE admins SET password_hash = ?, salt = ? WHERE id = ?', hash, salt, admin.id);
    return true;
  }

  // True while the admin still has the public demo password
  async function usesDefaultPassword() {
    if (!admin) return false;
    const row = await db.getFirstAsync<{ password_hash: string }>(
      'SELECT password_hash FROM admins WHERE id = ?',
      admin.id
    );
    return row?.password_hash === DEFAULT_PASSWORD_HASH;
  }

  function logout() {
    setAdmin(null);
  }

  return (
    <AuthContext.Provider value={{ admin, login, verifyPassword, changePassword, usesDefaultPassword, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
