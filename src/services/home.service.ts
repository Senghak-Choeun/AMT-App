import { authRequest } from '@/services/apiClient';
import { memberService } from '@/services/member.service';
import type { TranslationKey } from '@/i18n';
import type { HomeEvent, HomeNewsItem, HomeScreenData } from '@/services/service.dto';

export class HomeService {
  getEvents(token: string, limit = 20): Promise<HomeEvent[]> {
    return authRequest<HomeEvent[]>('/event/events', token, { params: { limit } });
  }

  getFallbackNews(copy: Record<TranslationKey, string>): HomeNewsItem[] {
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

  async getScreenData(token: string): Promise<HomeScreenData> {
    const [profile, events, notifications] = await Promise.all([
      memberService.getMyProfile(token),
      this.getEvents(token),
      memberService.getUnreadNotificationCount(token),
    ]);

    return {
      profile,
      events,
      unreadCount: notifications.unreadCount,
      errors: [],
    };
  }
}

export const homeService = new HomeService();
export type { HomeNewsItem, HomeScreenData } from '@/services/service.dto';
