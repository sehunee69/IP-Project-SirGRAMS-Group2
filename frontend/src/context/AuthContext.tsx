import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import {
  UserProfileDto,
  UserRole,
  fetchCurrentUser,
  loginUser,
  registerUser,
  setAuthToken,
} from '@/services/sirgramsApi';

const TOKEN_STORAGE_KEY = 'sirgrams_auth_token_v1';

function readStoredToken(): string | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }
  return null;
}

function writeStoredToken(token: string | null): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      if (token) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }
}

interface AuthContextValue {
  user: UserProfileDto | null;
  token: string | null;
  role: UserRole;
  isAuthenticated: boolean;
  isGuest: boolean;
  authLoading: boolean;
  login: (identifier: string, password: string) => Promise<UserProfileDto>;
  register: (fullName: string, email: string, password: string) => Promise<UserProfileDto>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  role: 'guest',
  isAuthenticated: false,
  isGuest: true,
  authLoading: false,
  login: async () => {
    throw new Error('AuthProvider not mounted');
  },
  register: async () => {
    throw new Error('AuthProvider not mounted');
  },
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfileDto | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  // Restore saved JWT session on mount; default cleanly to Guest if absent or invalid
  useEffect(() => {
    const saved = readStoredToken();
    if (!saved) {
      setAuthToken(null);
      setAuthLoading(false);
      return;
    }

    setAuthToken(saved);
    const controller = new AbortController();
    fetchCurrentUser(controller.signal)
      .then((profile) => {
        if (controller.signal.aborted) return;
        setTokenState(saved);
        setUser(profile);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setAuthToken(null);
        writeStoredToken(null);
        setTokenState(null);
        setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setAuthLoading(false);
      });

    return () => controller.abort();
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await loginUser({ identifier, password });
    setAuthToken(res.token);
    writeStoredToken(res.token);
    setTokenState(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    const res = await registerUser({ fullName, email, password });
    setAuthToken(res.token);
    writeStoredToken(res.token);
    setTokenState(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    writeStoredToken(null);
    setTokenState(null);
    setUser(null);
  }, []);

  const normalizedRole: UserRole =
    user?.role === 'admin'
      ? 'admin'
      : user?.role === 'registered'
        ? 'registered'
        : 'guest';

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      role: normalizedRole,
      isAuthenticated: Boolean(user && token),
      isGuest: !user || !token,
      authLoading,
      login,
      register,
      logout,
    }),
    [authLoading, login, logout, normalizedRole, register, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
