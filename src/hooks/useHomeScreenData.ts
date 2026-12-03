import { useCallback, useEffect, useState } from 'react';

import { getHomeScreenData, type HomeScreenData } from '@/services/home';
import { useAppStore } from '@/store/useAppStore';
// ==================================
type StoredHomeData = {
  token: string;
  data: HomeScreenData;
};

type HomeScreenState = {
  data: HomeScreenData | null;
  error: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  refresh: () => Promise<void>;
};
// ==================================

export function useHomeScreenData(token: string | null): HomeScreenState {
  const [storedData, setStoredData] = useState<StoredHomeData | null>(null);
  const [failedToken, setFailedToken] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;

    void getHomeScreenData(token)
      .then((data) => {
        if (active) {
          setStoredData({ token, data });
          setFailedToken(null);
          if (data.errors.length) {
            console.warn('[Home] Some home requests failed:', data.errors);
          }
          if (data.profile) useAppStore.getState().setProfile(data.profile);
          if (data.unreadCount !== null) {
            useAppStore.getState().setUnreadNotificationCount(data.unreadCount);
          }
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setFailedToken(token);
          console.warn('[Home] Failed to load home data:', error);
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
      setFailedToken(null);
      if (data.errors.length) {
        console.warn('[Home] Some home requests failed:', data.errors);
      }
      if (data.profile) useAppStore.getState().setProfile(data.profile);
      if (data.unreadCount !== null) {
        useAppStore.getState().setUnreadNotificationCount(data.unreadCount);
      }
    } catch (error) {
      setFailedToken(token);
      console.warn('[Home] Failed to refresh home data:', error);
    } finally {
      setRefreshing(false);
    }
  }, [token]);

  return {
    data: token && storedData?.token === token ? storedData.data : null,
    error: Boolean(token && (
      failedToken === token ||
      storedData?.token === token && storedData.data.allRequestsFailed
    )),
    isLoading: Boolean(token && storedData?.token !== token && failedToken !== token),
    isRefreshing: refreshing,
    refresh,
  };
}
