import {
  getHomeEvents,
  getMyProfile,
  getUnreadNotificationCount,
} from '@/services/api';
import type { TranslationKey } from '@/i18n';
// ==================================
export type HomeNewsItem = {
  id: string;
  title: string;
  description: string;
  dateLabel: string;
  hasAttachments: boolean;
};
// ==================================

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
  const [profile, events, notifications] = await Promise.all([
    getMyProfile(token),
    getHomeEvents(token),
    getUnreadNotificationCount(token),
  ]);

  return {
    profile,
    events,
    unreadCount: notifications.unreadCount,
  };
}

export type HomeScreenData = Awaited<ReturnType<typeof getHomeScreenData>>;
