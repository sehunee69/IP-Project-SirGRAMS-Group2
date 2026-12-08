import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export interface AppThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderSubtle: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  icon: string;
  headerBg: string;
  navBg: string;
  warningBg: string;
  warningBorder: string;
  warningTitle: string;
  warningBody: string;
}

const LIGHT_COLORS: AppThemeColors = {
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  border: '#E2E8F0',
  borderSubtle: '#F1F5F9',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  icon: '#0F172A',
  headerBg: '#FFFFFF',
  navBg: '#FFFFFF',
  warningBg: '#FEF2F2',
  warningBorder: '#FECACA',
  warningTitle: '#991B1B',
  warningBody: '#7F1D1D',
};

const DARK_COLORS: AppThemeColors = {
  background: '#0B0F14',
  surface: '#121821',
  surfaceMuted: '#1A2230',
  border: '#243044',
  borderSubtle: '#1E293B',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  icon: '#F8FAFC',
  headerBg: '#121821',
  navBg: '#121821',
  warningBg: '#2A1215',
  warningBorder: '#7F1D1D',
  warningTitle: '#FCA5A5',
  warningBody: '#FECACA',
};

const STORAGE_KEY = 'sirgrams_theme_mode';

interface AppThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: AppThemeColors;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const AppThemeContext = createContext<AppThemeContextValue>({
  mode: 'light',
  isDark: false,
  colors: LIGHT_COLORS,
  setMode: () => {},
  toggleMode: () => {},
});

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === 'dark' || saved === 'light') return saved;
      } catch {
        // ignore storage errors
      }
    }
    return 'light';
  });

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, mode);
      } catch {
        // ignore storage errors
      }
    }
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo<AppThemeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      colors: mode === 'dark' ? DARK_COLORS : LIGHT_COLORS,
      setMode,
      toggleMode,
    }),
    [mode, setMode, toggleMode]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme(): AppThemeContextValue {
  return useContext(AppThemeContext);
}
