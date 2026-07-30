import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { storage } from '@/lib/storage';
import type { User } from '@/lib/types';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const saveSession = useCallback(async (
    nextUser: User,
    accessToken: string,
    refreshToken: string,
  ) => {
    await Promise.all([
      storage.set('accessToken', accessToken),
      storage.set('refreshToken', refreshToken),
    ]);
    setUser(nextUser);
  }, []);

  const logout = useCallback(async () => {
    await Promise.all([
      storage.remove('accessToken'),
      storage.remove('refreshToken'),
    ]);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const nextUser = await api.auth.me();
    setUser(nextUser);
  }, []);

  useEffect(() => {
    storage.get('accessToken')
      .then((token) => token ? refreshUser() : undefined)
      .catch(logout)
      .finally(() => setLoading(false));
  }, [logout, refreshUser]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    login: async (email, password) => {
      const session = await api.auth.login(email, password);
      await saveSession(session.user, session.accessToken, session.refreshToken);
      return session.user;
    },
    register: async (payload) => {
      const session = await api.auth.register(payload);
      await saveSession(session.user, session.accessToken, session.refreshToken);
      return session.user;
    },
    logout,
    refreshUser,
  }), [loading, logout, refreshUser, saveSession, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
