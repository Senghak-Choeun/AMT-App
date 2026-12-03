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
  const [profileResult, eventsResult, notificationsResult] = await Promise.allSettled([
    getMyProfile(token),
    getHomeEvents(token),
    getUnreadNotificationCount(token),
  ]);

  const errors: string[] = [];
  if (profileResult.status === 'rejected') {
    errors.push(profileResult.reason instanceof Error ? profileResult.reason.message : 'Unable to load profile');
  }
  if (eventsResult.status === 'rejected') {
    errors.push(eventsResult.reason instanceof Error ? eventsResult.reason.message : 'Unable to load events');
  }
  if (notificationsResult.status === 'rejected') {
    errors.push(
      notificationsResult.reason instanceof Error
        ? notificationsResult.reason.message
        : 'Unable to load notifications',
    );
  }

  return {
    profile: profileResult.status === 'fulfilled' ? profileResult.value : null,
    events: eventsResult.status === 'fulfilled' ? eventsResult.value : [],
    unreadCount: notificationsResult.status === 'fulfilled'
      ? notificationsResult.value.unreadCount
      : null,
    errors,
    allRequestsFailed:
      profileResult.status === 'rejected' &&
      eventsResult.status === 'rejected' &&
      notificationsResult.status === 'rejected',
  };
}

export type HomeScreenData = Awaited<ReturnType<typeof getHomeScreenData>>;
