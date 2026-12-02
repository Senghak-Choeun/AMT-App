import { useCallback, useEffect, useState } from 'react';

import { getHomeScreenData, type HomeScreenData } from '@/services/home';
import { useAppStore } from '@/store/useAppStore';
// ==================================
type StoredHomeData = {
  token: string;
  data: HomeScreenData;
};

type StoredError = {
  token: string;
  message: string;
};

type HomeScreenState = {
  data: HomeScreenData | null;
  error: string | null;
  isLoading: boolean;
  isRefreshing: boolean;
  refresh: () => Promise<void>;
};
// ==================================

export function useHomeScreenData(token: string | null): HomeScreenState {
  const [storedData, setStoredData] = useState<StoredHomeData | null>(null);
  const [storedError, setStoredError] = useState<StoredError | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;

    void getHomeScreenData(token)
      .then((data) => {
        if (active) {
          setStoredData({ token, data });
          setStoredError(data.failedRequests.length ? { token, message: data.failedRequests.join(', ') } : null);
          if (data.profile) useAppStore.getState().setProfile(data.profile);
          useAppStore.getState().setUnreadNotificationCount(data.unreadCount);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setStoredError({
            token,
            message: error instanceof Error ? error.message : 'Unable to load home data',
          });
        }
      });

    return () => { active = false; };
  }, [token]);

  const refresh = useCallback(async () => {
    if (!token) return;
    setRefreshing(true);
    try {
      const data = await getHomeScreenData(token);
      setStoredData({ token, data });
      setStoredError(data.failedRequests.length ? { token, message: data.failedRequests.join(', ') } : null);
      if (data.profile) useAppStore.getState().setProfile(data.profile);
      useAppStore.getState().setUnreadNotificationCount(data.unreadCount);
    } catch (error) {
      setStoredError({
        token,
        message: error instanceof Error ? error.message : 'Unable to load home data',
      });
    } finally {
      setRefreshing(false);
    }
  }, [token]);

  return {
    data: token && storedData?.token === token ? storedData.data : null,
    error: token && storedError?.token === token ? storedError.message : null,
    isLoading: Boolean(token && storedData?.token !== token && storedError?.token !== token),
    isRefreshing: refreshing,
    refresh,
  };
}
