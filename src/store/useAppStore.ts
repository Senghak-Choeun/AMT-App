import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import { Appearance, Platform } from 'react-native';

import { getBackendHealth } from '@/services/api';
import type { MemberProfile } from '@/services/service.dto';

const TOKEN_KEY = 'amt.auth.token';
const LOCALE_KEY = 'amt.locale';

async function readStoredValue(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof globalThis.localStorage !== 'undefined') {
      const value = globalThis.localStorage.getItem(key);
      if (value !== null) return value;
    }
  } else {
    const value = await SecureStore.getItemAsync(key).catch(() => null);
    if (value !== null) return value;
  }
  return AsyncStorage.getItem(key).catch(() => null);
}

async function writeStoredValue(key: string, value: string | null): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof globalThis.localStorage === 'undefined') return;
    if (value === null) {
      globalThis.localStorage.removeItem(key);
    } else {
      globalThis.localStorage.setItem(key, value);
    }
    return;
  }

  if (value === null) {
    await SecureStore.deleteItemAsync(key).catch(() => undefined);
  } else {
    await SecureStore.setItemAsync(key, value).catch(() => undefined);
  }
}

type BackendStatus = 'idle' | 'loading' | 'online' | 'offline';
export type Locale = 'en' | 'kh';

const countedReadNotifications = new Set<string>();

function applyDarkMode(darkMode: boolean) {
  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', darkMode);
      document.documentElement.classList.toggle('light', !darkMode);
      document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';
    }
    return;
  }
  Appearance.setColorScheme(darkMode ? 'dark' : 'light');
}

type AppState = {
  token: string | null;
  locale: Locale;
  darkMode: boolean;
  backendStatus: BackendStatus;
  backendMessage: string | null;
  profile: MemberProfile | null;
  registrationName: string;
  registrationEmail: string;
  registrationPhone: string;
  notificationsEnabled: boolean | null;
  unreadNotificationCount: number | null;
  cameraPermissionStatus: 'unknown' | 'granted' | 'denied';
  setToken: (token: string | null) => void;
  setProfile: (profile: MemberProfile | null) => void;
  setRegistrationProfile: (name: string, email: string, phone: string) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setUnreadNotificationCount: (count: number) => void;
  setCameraPermissionStatus: (status: 'unknown' | 'granted' | 'denied') => void;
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
  registrationName: '',
  registrationEmail: '',
  registrationPhone: '',
  notificationsEnabled: null,
  unreadNotificationCount: null,
  cameraPermissionStatus: 'unknown',
  setToken: (token) => {
    void writeStoredValue(TOKEN_KEY, token);
    set((state) => {
      if (state.token !== token) {
        countedReadNotifications.clear();
        return {
          token,
          profile: null,
          registrationName: '',
          registrationEmail: '',
          registrationPhone: '',
          unreadNotificationCount: null,
        };
      }
      return token
        ? { token }
        : {
            token,
            profile: null,
            registrationName: '',
            registrationEmail: '',
            registrationPhone: '',
          };
    });
  },
  setProfile: (profile) => set((state) => ({
    profile: profile
      ? {
          ...profile,
          full_name: profile.full_name ?? (state.registrationName || null),
          email: profile.email || state.registrationEmail,
          phone: profile.phone ?? (state.registrationPhone || null),
        }
      : null,
  })),
  setRegistrationProfile: (name, email, phone) => set((state) => ({
    registrationName: name,
    registrationEmail: email,
    registrationPhone: phone,
    profile: state.profile
      ? {
          ...state.profile,
          full_name: state.profile.full_name ?? (name || null),
          email: state.profile.email || email,
          phone: state.profile.phone ?? (phone || null),
        }
      : null,
  })),
  setNotificationsEnabled: (enabled) => {
    set({ notificationsEnabled: enabled });
    void AsyncStorage.setItem('amt.notificationsEnabled', String(enabled)).catch(() => undefined);
  },
  setUnreadNotificationCount: (count) => set({ unreadNotificationCount: Math.max(0, count) }),
  setCameraPermissionStatus: (status) => {
    set({ cameraPermissionStatus: status });
    void AsyncStorage.setItem('amt.cameraPermissionStatus', status).catch(() => undefined);
  },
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
    void writeStoredValue(LOCALE_KEY, locale);
  },
  toggleLocale: () => set((state) => {
    const locale = state.locale === 'en' ? 'kh' : 'en';
    void writeStoredValue(LOCALE_KEY, locale);
    return { locale };
  }),
  toggleDarkMode: () => set((state) => {
    const darkMode = !state.darkMode;
    applyDarkMode(darkMode);
    void AsyncStorage.setItem('amt.darkMode', String(darkMode)).catch(() => undefined);
    return { darkMode };
  }),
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
    const locale = await readStoredValue(LOCALE_KEY);
    if (locale === 'en' || locale === 'kh') {
      useAppStore.getState().setLocale(locale);
    }
  } catch {
    // Keep the in-memory default locale if storage is unavailable.
  }
}

export async function hydrateDarkMode(): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem('amt.darkMode');
    const darkMode = stored === 'true';
    applyDarkMode(darkMode);
    if (stored === 'true' || stored === 'false') {
      useAppStore.setState({ darkMode });
    }
  } catch {
    applyDarkMode(false);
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

export async function hydrateCameraPermission(): Promise<void> {
  try {
    const current = await ImagePicker.getCameraPermissionsAsync();
    const status = current.granted ? 'granted' : 'denied';
    useAppStore.setState({ cameraPermissionStatus: status });
    await AsyncStorage.setItem('amt.cameraPermissionStatus', status);
    return;
  } catch {
    // Storage is a fallback if the OS permission API is unavailable.
  }

  try {
    const status = await AsyncStorage.getItem('amt.cameraPermissionStatus');
    if (status === 'granted' || status === 'denied') {
      useAppStore.setState({ cameraPermissionStatus: status });
    }
  } catch {
    // Keep the in-memory unknown state if storage is unavailable.
  }
}

export async function hydrateAppStore(): Promise<void> {
  const [token, locale] = await Promise.all([
    readStoredValue(TOKEN_KEY),
    readStoredValue(LOCALE_KEY),
  ]);
  useAppStore.setState({
    token,
    locale: locale === 'kh' ? 'kh' : 'en',
  });
}
