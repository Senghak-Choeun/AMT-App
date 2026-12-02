import { authRequest } from '@/services/apiClient';
import type {
  DocumentAsset,
  IdentitySubmission,
  MemberDocument,
  MemberProfile,
  MemberProfileUpdate,
  NotificationListQuery,
  NotificationPreference,
  AppNotification,
  UnreadNotificationCount,
} from '@/services/service.dto';

export class MemberService {
  getMyProfile(token: string): Promise<MemberProfile> {
    return authRequest<MemberProfile>('/members/api/v1/members/me', token);
  }

  updateMyProfile(token: string, payload: MemberProfileUpdate): Promise<MemberProfile> {
    return authRequest<MemberProfile>('/members/api/v1/members/me', token, {
      method: 'PATCH',
      data: payload,
    });
  }

  submitMyIdentity(token: string, payload: IdentitySubmission): Promise<MemberProfile> {
    return authRequest<MemberProfile>('/members/api/v1/members/me/identity', token, {
      method: 'POST',
      data: payload,
    });
  }

  async uploadMyDocument(
    token: string,
    asset: DocumentAsset,
    title: string,
    docType: 'id_document' | 'other' = 'other',
  ): Promise<MemberDocument> {
    const data = new FormData();
    data.append('file', { uri: asset.uri, name: asset.name, type: asset.mimeType } as unknown as Blob);
    data.append('title', title);
    data.append('doc_type', docType);
    return authRequest<MemberDocument>('/members/api/v1/members/me/documents', token, {
      method: 'POST',
      data,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }

  getMyDocuments(token: string): Promise<MemberDocument[]> {
    return authRequest<MemberDocument[]>('/members/api/v1/members/me/documents?skip=0&limit=20', token);
  }

  downloadMyDocument(token: string, documentId: string): Promise<ArrayBuffer> {
    return authRequest<ArrayBuffer>(
      `/members/api/v1/members/me/documents/${encodeURIComponent(documentId)}/download`,
      token,
      { responseType: 'arraybuffer' },
    );
  }

  getUnreadNotificationCount(token: string): Promise<UnreadNotificationCount> {
    return authRequest<UnreadNotificationCount>(
      '/notification/api/v1/notifications/unread-count',
      token,
    );
  }

  getNotifications(token: string, options: NotificationListQuery = {}): Promise<AppNotification[]> {
    return authRequest<AppNotification[]>('/notification/api/v1/notifications', token, {
      params: options,
    });
  }

  getNotification(token: string, id: string): Promise<AppNotification> {
    return authRequest<AppNotification>(
      `/notification/api/v1/notifications/${encodeURIComponent(id)}`,
      token,
    );
  }

  markNotificationRead(token: string, id: string): Promise<AppNotification> {
    return authRequest<AppNotification>(
      `/notification/api/v1/notifications/${encodeURIComponent(id)}/read`,
      token,
      { method: 'PATCH' },
    );
  }

  getNotificationPreference(token: string): Promise<NotificationPreference> {
    return authRequest<NotificationPreference>('/notification/api/v1/notification-preferences/me', token);
  }

  updateNotificationPreference(token: string, inAppEnabled: boolean): Promise<NotificationPreference> {
    return authRequest<NotificationPreference>('/notification/api/v1/notification-preferences/me', token, {
      method: 'PATCH',
      data: { inAppEnabled },
    });
  }
}

export const memberService = new MemberService();
