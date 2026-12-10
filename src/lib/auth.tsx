import * as Crypto from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import {
  getAdminById,
  getAdminByUsername,
  getSetting,
  setAdminPassword,
  setAdminUsername,
  setSetting,
  SETTING,
} from '@/db/queries';
import { DEMO_MODE } from '@/config/app';
import { checkPassword, hashPassword } from './password';

export type Admin = { id: number; username: string };

// Wrong passwords allowed before the login is locked, and for how long.
// Kept in the database, so reloading the page does not reset the lock.
export const MAX_LOGIN_ATTEMPTS = 3;
export const LOCK_SECONDS = 30;

export type LoginResult = { ok: true } | { ok: false; lockedSeconds: number; attemptsLeft: number };

type AuthContextValue = {
  admin: Admin | null; // null = nobody logged in
  mustChangePassword: boolean; // production builds: the public default password must be replaced first
  login: (username: string, password: string) => Promise<LoginResult>;
  lockedSecondsLeft: () => Promise<number>;
  verifyPassword: (password: string) => Promise<boolean>;
  changePassword: (current: string, next: string) => Promise<boolean>;
  changeUsername: (password: string, username: string) => Promise<boolean>;
  usesDefaultPassword: () => Promise<boolean>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Hashing takes a moment on phones; this lets the spinner appear before it starts
const nextFrame = () => new Promise((r) => setTimeout(r, 16));

export function AuthProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [mustChangePassword, setMustChangePassword] = useState(false);

  const lockedSecondsLeft = useCallback(async () => {
    const until = Number(await getSetting(db, SETTING.loginLockedUntil)) || 0;
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
  }, [db]);

  // Checks a password for an admin row; old-format hashes are upgraded on success
  const check = useCallback(
    async (row: { id: number; password_hash: string; salt: string; default_password: number }, password: string) => {
      await nextFrame();
      const { ok, needsUpgrade } = checkPassword(password, row.salt, row.password_hash);
      if (ok && needsUpgrade) {
        await setAdminPassword(db, row.id, hashPassword(password, row.salt), row.salt, row.default_password === 1);
      }
      return ok;
    },
    [db]
  );

  const login = useCallback(
    async (username: string, password: string): Promise<LoginResult> => {
      const locked = await lockedSecondsLeft();
      if (locked > 0) return { ok: false, lockedSeconds: locked, attemptsLeft: 0 };

      const row = await getAdminByUsername(db, username.trim());
      if (row && (await check(row, password))) {
        await setSetting(db, SETTING.loginFailed, '0');
        setMustChangePassword(!DEMO_MODE && row.default_password === 1);
        setAdmin({ id: row.id, username: row.username });
        return { ok: true };
      }

      const failed = (Number(await getSetting(db, SETTING.loginFailed)) || 0) + 1;
      if (failed >= MAX_LOGIN_ATTEMPTS) {
        await setSetting(db, SETTING.loginFailed, '0');
        await setSetting(db, SETTING.loginLockedUntil, String(Date.now() + LOCK_SECONDS * 1000));
        return { ok: false, lockedSeconds: LOCK_SECONDS, attemptsLeft: 0 };
      }
      await setSetting(db, SETTING.loginFailed, String(failed));
      return { ok: false, lockedSeconds: 0, attemptsLeft: MAX_LOGIN_ATTEMPTS - failed };
    },
    [db, check, lockedSecondsLeft]
  );

  // Checks the password of the admin who is ALREADY logged in (e.g. before adding a member)
  const verifyPassword = useCallback(
    async (password: string) => {
      if (!admin) return false;
      const row = await getAdminById(db, admin.id);
      return row ? check(row, password) : false;
    },
    [db, admin, check]
  );

  // Sets a new password, with a new random salt. Returns false if the current password is wrong.
  const changePassword = useCallback(
    async (current: string, next: string) => {
      if (!admin || !(await verifyPassword(current))) return false;
      const salt = Crypto.randomUUID();
      await setAdminPassword(db, admin.id, hashPassword(next, salt), salt, false);
      setMustChangePassword(false);
      return true;
    },
    [db, admin, verifyPassword]
  );

  const changeUsername = useCallback(
    async (password: string, username: string) => {
      if (!admin || !(await verifyPassword(password))) return false;
      await setAdminUsername(db, admin.id, username.trim());
      setAdmin({ id: admin.id, username: username.trim() });
      return true;
    },
    [db, admin, verifyPassword]
  );

  // True while the admin still has the public demo password
  const usesDefaultPassword = useCallback(async () => {
    if (!admin) return false;
    const row = await getAdminById(db, admin.id);
    return row?.default_password === 1;
  }, [db, admin]);

  const logout = useCallback(() => {
    setAdmin(null);
    setMustChangePassword(false);
  }, []);

  const value = useMemo(
    () => ({
      admin,
      mustChangePassword,
      login,
      lockedSecondsLeft,
      verifyPassword,
      changePassword,
      changeUsername,
      usesDefaultPassword,
      logout,
    }),
    [admin, mustChangePassword, login, lockedSecondsLeft, verifyPassword, changePassword, changeUsername, usesDefaultPassword, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
