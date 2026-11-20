import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getBackendHealth } from '@/services/api';
import type { MemberProfile } from '@/services/service.dto';

type BackendStatus = 'idle' | 'loading' | 'online' | 'offline';
export type Locale = 'en' | 'kh';

type AppState = {
  token: string | null;
  locale: Locale;
  darkMode: boolean;
  backendStatus: BackendStatus;
  backendMessage: string | null;
  profile: MemberProfile | null;
  setToken: (token: string | null) => void;
  setProfile: (profile: MemberProfile | null) => void;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  toggleDarkMode: () => void;
  checkBackendHealth: () => Promise<void>;
};

export const useAppStore = create<AppState>((set) => ({
  token: null,
  locale: 'en',
  darkMode: false,
  backendStatus: 'idle',
  backendMessage: null,
  profile: null,
  setToken: (token) => set(token ? { token } : { token, profile: null }),
  setProfile: (profile) => set({ profile }),
  setLocale: (locale) => {
    set({ locale });
    void AsyncStorage.setItem('amt.locale', locale).catch(() => undefined);
  },
  toggleLocale: () => set((state) => {
    const locale = state.locale === 'en' ? 'kh' : 'en';
    void AsyncStorage.setItem('amt.locale', locale).catch(() => undefined);
    return { locale };
  }),
  toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
  checkBackendHealth: async () => {
    set({ backendStatus: 'loading', backendMessage: null });

    try {
      const health = await getBackendHealth();
      set({
        backendStatus: 'online',
        backendMessage: `Backend status: ${health.status}`,
      });
    } catch (error) {
      set({
        backendStatus: 'offline',
        backendMessage: error instanceof Error ? error.message : 'Backend is unavailable',
      });
    }
  },
}));

export async function hydrateLocale(): Promise<void> {
  try {
    const locale = await AsyncStorage.getItem('amt.locale');
    if (locale === 'en' || locale === 'kh') {
      useAppStore.getState().setLocale(locale);
    }
  } catch {
    // Keep the in-memory default locale if storage is unavailable.
  }
}
