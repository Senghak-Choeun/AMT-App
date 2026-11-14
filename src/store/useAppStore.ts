import { create } from 'zustand';

import { getBackendHealth } from '@/services/api';

type BackendStatus = 'idle' | 'loading' | 'online' | 'offline';
export type Locale = 'en' | 'kh';

type AppState = {
  token: string | null;
  locale: Locale;
  backendStatus: BackendStatus;
  backendMessage: string | null;
  setToken: (token: string | null) => void;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  checkBackendHealth: () => Promise<void>;
};

export const useAppStore = create<AppState>((set) => ({
  token: null,
  locale: 'en',
  backendStatus: 'idle',
  backendMessage: null,
  setToken: (token) => set({ token }),
  setLocale: (locale) => set({ locale }),
  toggleLocale: () => set((state) => ({ locale: state.locale === 'en' ? 'kh' : 'en' })),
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
