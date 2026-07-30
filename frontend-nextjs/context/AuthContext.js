'use client';
import { createContext, useContext, useState, useEffect } from 'react';
import { auth as authApi, setAccessToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const saveSession = (data) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  };

  useEffect(() => {
    ['accessToken', 'refreshToken', 'token', 'authToken'].forEach((key) =>
      localStorage.removeItem(key)
    );

    const clearSession = () => {
      setAccessToken(null);
      setUser(null);
    };

    window.addEventListener('bagimdan:auth-expired', clearSession);
    authApi.refresh()
      .then(() => authApi.me())
      .then(({ data }) => setUser(data))
      .catch(clearSession)
      .finally(() => setLoading(false));

    return () => window.removeEventListener('bagimdan:auth-expired', clearSession);
  }, []);

  const login = async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    const { data } = await authApi.login({ email: normalizedEmail, password });
    return saveSession(data);
  };

  const register = async (formData) => {
    const { data } = await authApi.register(formData);
    if (data.accessToken) saveSession(data);
    return data;
  };

  const verifyEmail = async (email, verificationToken) => {
    const { data } = await authApi.verifyEmail({ email, token: verificationToken });
    return saveSession(data);
  };

  const refreshUser = async () => {
    const { data } = await authApi.me();
    setUser(data);
    return data;
  };

  const updateProfile = async (profile) => {
    const { data } = await authApi.updateProfile(profile);
    setUser(current => ({ ...current, ...data }));
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      register,
      verifyEmail,
      refreshUser,
      updateProfile,
      logout,
      isAuthenticated: !!user,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
