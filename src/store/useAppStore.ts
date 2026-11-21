import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getBackendHealth } from '@/services/api';
import type { MemberProfile } from '@/services/service.dto';

type BackendStatus = 'idle' | 'loading' | 'online' | 'offline';
export type Locale = 'en' | 'kh';

const countedReadNotifications = new Set<string>();

type AppState = {
  token: string | null;
  locale: Locale;
  darkMode: boolean;
  backendStatus: BackendStatus;
  backendMessage: string | null;
  profile: MemberProfile | null;
  notificationsEnabled: boolean | null;
  unreadNotificationCount: number | null;
  setToken: (token: string | null) => void;
  setProfile: (profile: MemberProfile | null) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setUnreadNotificationCount: (count: number) => void;
  decreaseUnreadForNotification: (id: string) => void;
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
  notificationsEnabled: null,
  unreadNotificationCount: null,
  setToken: (token) => set((state) => {
    if (state.token !== token) {
      countedReadNotifications.clear();
      return { ...(token ? {} : { profile: null }), token, unreadNotificationCount: null };
    }
    return token ? { token } : { token, profile: null };
  }),
  setProfile: (profile) => set({ profile }),
  setNotificationsEnabled: (enabled) => {
    set({ notificationsEnabled: enabled });
    void AsyncStorage.setItem('amt.notificationsEnabled', String(enabled)).catch(() => undefined);
  },
  setUnreadNotificationCount: (count) => set({ unreadNotificationCount: Math.max(0, count) }),
  decreaseUnreadForNotification: (id) => set((state) => {
    if (countedReadNotifications.has(id)) return state;
    countedReadNotifications.add(id);
    return {
      unreadNotificationCount: state.unreadNotificationCount === null
        ? null
        : Math.max(0, state.unreadNotificationCount - 1),
    };
  }),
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

export async function hydrateNotificationPreference(): Promise<void> {
  try {
    const enabled = await AsyncStorage.getItem('amt.notificationsEnabled');
    if (enabled === 'true' || enabled === 'false') {
      useAppStore.setState({ notificationsEnabled: enabled === 'true' });
    }
  } catch {
    // Keep the in-memory default if storage is unavailable.
  }
}
