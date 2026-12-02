import {
  getHomeEvents,
  getMyProfile,
  getUnreadNotificationCount,
} from '@/services/api';
import type { TranslationKey } from '@/i18n';
import {HomeNewsItem} from '@/services/service.dto';

export function getFallbackHomeNews(copy: Record<TranslationKey, string>): HomeNewsItem[] {
  return [
    {
      id: 'community-ceremony',
      title: copy.highlightCommunityTitle,
      description: copy.highlightCommunityDescription,
      dateLabel: '',
      hasAttachments: true,
    },
    {
      id: 'students-together',
      title: copy.highlightStudentsTitle,
      description: copy.highlightStudentsDescription,
      dateLabel: '',
      hasAttachments: true,
    },
    {
      id: 'community-wellness',
      title: copy.highlightWellnessTitle,
      description: copy.highlightWellnessDescription,
      dateLabel: '',
      hasAttachments: true,
    },
  ];
}

export async function getHomeScreenData(token: string) {
  const [profile, events, notifications] = await Promise.allSettled([
    getMyProfile(token),
    getHomeEvents(token),
    getUnreadNotificationCount(token),
  ]);

  const failedRequests = [
    profile.status === 'rejected' ? 'profile' : null,
    events.status === 'rejected' ? 'events' : null,
    notifications.status === 'rejected' ? 'notifications' : null,
  ].filter((request): request is string => request !== null);

  if (__DEV__ && failedRequests.length) console.warn('Home data requests failed:', failedRequests);

  return {
    profile: profile.status === 'fulfilled' ? profile.value : null,
    events: events.status === 'fulfilled' ? events.value : [],
    unreadCount: notifications.status === 'fulfilled' ? notifications.value.unreadCount : 0,
    failedRequests,
  };
}

export type HomeScreenData = Awaited<ReturnType<typeof getHomeScreenData>>;
