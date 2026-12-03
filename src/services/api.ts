import { API_BASE_URL, authRequest, getGatewayAssetUrl, publicRequest } from '@/services/apiClient';
import {
  HealthResponse,
  UnreadNotificationCount,
  HomeEvent,
  MemberProfile,
  MemberProfileUpdate,
  MemberDocument,
  LeaveRequestPayload,
  AuthResponse,
  RegisterResponse,
  RegisterPayload,
  LoginPayload,
  ChangePasswordPayload,
  AppNotification,
  NotificationPreference,
  IdentitySubmission,
  RegistrationProfile,
} from '@/services/service.dto';

export type {
  HomeEvent,
  MemberProfile,
  MemberProfileUpdate,
  MemberDocument,
} from '@/services/service.dto';
export { getGatewayAssetUrl } from '@/services/apiClient';

export const DEMO_EVENT_IMAGE_URL = `${API_BASE_URL}/uploads/events/IMG_3255.jpg`;

export function getBackendHealth(): Promise<HealthResponse> {
  return publicRequest<HealthResponse>('/health');
}

export function login(payload: LoginPayload): Promise<AuthResponse> {
  return publicRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    data: payload,
  });
}

export function changePassword(token: string, payload: ChangePasswordPayload): Promise<{ message: string }> {
  return authRequest<{ message: string }>('/auth/change-password', token, {
    method: 'POST',
    data: payload,
  });
}

export function register(payload: RegisterPayload): Promise<RegisterResponse> {
  return publicRequest<RegisterResponse>('/register/register', {
    method: 'POST',
    data: payload,
  });
}

export function getRegistrationProfile(token: string): Promise<RegistrationProfile> {
  return authRequest<RegistrationProfile>('/register/me', token);
}

export function createLeaveRequest(
  token: string,
  payload: LeaveRequestPayload,
): Promise<unknown> {
  return authRequest('/request/leave-requests', token, {
    method: 'POST',
    data: payload,
  });
}

export function getMyLeaveRequests(token: string): Promise<unknown[]> {
  return authRequest<unknown[]>('/request/leave-requests', token);
}

export function getMyProfile(token: string): Promise<MemberProfile> {
  return authRequest<MemberProfile>('/members/api/v1/members/me', token);
}

export function updateMyProfile(token: string, payload: MemberProfileUpdate): Promise<MemberProfile> {
  return authRequest<MemberProfile>('/members/api/v1/members/me', token, {
    method: 'PATCH',
    data: payload,
  });
}

export function submitMyIdentity(token: string, payload: IdentitySubmission): Promise<MemberProfile> {
  return authRequest<MemberProfile>('/members/api/v1/members/me/identity', token, { method: 'POST', data: payload });
}

export async function uploadMyDocument(
  token: string,
  asset: { uri: string; name: string; mimeType: string },
  title: string,
  docType: 'id_document' | 'other' = 'other',
): Promise<MemberDocument> {
  const data = new FormData();
  data.append('file', { uri: asset.uri, name: asset.name, type: asset.mimeType } as unknown as Blob);
  data.append('title', title);
  data.append('doc_type', docType);
  return authRequest<MemberDocument>('/members/api/v1/members/me/documents', token, {
    method: 'POST', data, headers: { 'Content-Type': 'multipart/form-data' },
  });
}

export function getMyDocuments(token: string): Promise<MemberDocument[]> {
  return authRequest<MemberDocument[]>('/members/api/v1/members/me/documents?skip=0&limit=20', token);
}

export function downloadMyDocument(token: string, documentId: string): Promise<ArrayBuffer> {
  return authRequest<ArrayBuffer>(
    `/members/api/v1/members/me/documents/${encodeURIComponent(documentId)}/download`,
    token,
    { responseType: 'arraybuffer' },
  );
}

export function getEvents(
  token: string,
  options: { skip?: number; limit?: number; upcoming?: boolean; category?: string } = {},
): Promise<HomeEvent[]> {
  return authRequest<HomeEvent[]>('/event/events', token, {
    params: options,
  });
}

export function getHomeEvents(token: string, limit = 20): Promise<HomeEvent[]> {
  return getEvents(token, { limit });
}

export function getEventImage(token: string, imageUrl: string): Promise<ArrayBuffer> {
  return authRequest<ArrayBuffer>(getGatewayAssetUrl(imageUrl), token, {
    responseType: 'arraybuffer',
    headers: { Accept: 'image/*' },
  });
}

export function getUnreadNotificationCount(token: string): Promise<UnreadNotificationCount> {
  return authRequest<UnreadNotificationCount>(
    '/notification/api/v1/notifications/unread-count',
    token,
  );
}

export function getNotifications(
  token: string,
  options: { skip?: number; limit?: number; read?: boolean; type?: string; since?: string } = {},
): Promise<AppNotification[]> {
  return authRequest<AppNotification[]>('/notification/api/v1/notifications', token, {
    params: options,
  });
}

export function getNotification(token: string, id: string): Promise<AppNotification> {
  return authRequest<AppNotification>(`/notification/api/v1/notifications/${encodeURIComponent(id)}`, token);
}

export function markNotificationRead(token: string, id: string): Promise<AppNotification> {
  return authRequest<AppNotification>(
    `/notification/api/v1/notifications/${encodeURIComponent(id)}/read`,
    token,
    { method: 'PATCH' },
  );
}

export function getNotificationPreference(token: string): Promise<NotificationPreference> {
  return authRequest<NotificationPreference>('/notification/api/v1/notification-preferences/me', token);
}

export function updateNotificationPreference(
  token: string,
  inAppEnabled: boolean,
): Promise<NotificationPreference> {
  return authRequest<NotificationPreference>('/notification/api/v1/notification-preferences/me', token, {
    method: 'PATCH',
    data: { inAppEnabled },
  });
}

export function registerPushToken(authToken: string, pushToken: string): Promise<{ status: string }> {
  return authRequest<{ status: string }>('/notification/api/v1/push-tokens', authToken, {
    method: 'POST',
    data: { token: pushToken },
  });
}

export function unregisterPushToken(authToken: string, pushToken: string): Promise<void> {
  return authRequest<void>('/notification/api/v1/push-tokens', authToken, {
    method: 'DELETE',
    data: { token: pushToken },
  });
}
