import { create } from 'zustand';

import { getBackendHealth } from '@/services/api';

type BackendStatus = 'idle' | 'loading' | 'online' | 'offline';

type AppState = {
  token: string | null;
  backendStatus: BackendStatus;
  backendMessage: string | null;
  setToken: (token: string | null) => void;
  checkBackendHealth: () => Promise<void>;
};

export const useAppStore = create<AppState>((set) => ({
  token: null,
  backendStatus: 'idle',
  backendMessage: null,
  setToken: (token) => set({ token }),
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
