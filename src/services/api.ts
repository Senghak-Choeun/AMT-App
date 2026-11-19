import Constants from 'expo-constants';

// ==================================
export type HealthResponse = {
  status: string;
};

export type LoginPayload = {
  emailid: string;
  pass: string;
  role: 'user' | 'admin';
};

export type AuthResponse = {
  message: string;
  user: {
    _id: string;
    name: string;
    emailid: string;
    role: 'user' | 'admin';
  };
  token: string;
};

export type RegisterPayload = {
  name: string;
  emailid: string;
  pass: string;
  mobile: string;
};

export type RegisterResponse = {
  message: string;
  user: {
    _id: string;
    name: string;
    emailid: string;
    mobile: number;
    role: 'user' | 'admin';
  };
};

export type LeaveRequestPayload = {
  reason: string;
  start_date: string;
  end_date: string;
};

export type MemberProfile = {
  id: string;
  user_id: string;
  email: string;
  role: string;
  full_name: string | null;
  phone: string | null;
  address: string | null;
  date_of_birth: string | null;
  created_at: string;
  updated_at: string;
};

export type HomeEvent = {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  start_at: string;
  end_at: string | null;
  status: string;
  images: string[];
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type UnreadNotificationCount = {
  unreadCount: number;
};

// ==================================

const expoHost = Constants.expoConfig?.hostUri?.split(':')[0];
const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL
  ?? (expoHost ? `http://${expoHost}:4000` : 'http://127.0.0.1:4000')
).replace(/\/$/, '');

export function getGatewayAssetUrl(assetUrl: string): string {
  const parsed = new URL(assetUrl, API_BASE_URL);
  const uploadPath = parsed.pathname.match(/\/uploads\/events\/[^/]+$/)?.[0];
  if (!uploadPath) return parsed.toString();

  const gatewayBase = API_BASE_URL.replace(/\/$/, '');
  return `${gatewayBase}/event${uploadPath}`;
}

type JsonRequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
};

async function request<T>(
  path: string,
  options: JsonRequestOptions = {},
  token?: string,
): Promise<T> {
  const { body, headers, ...init } = options;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...init,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null) as { message?: string } | null;
    throw new Error(errorBody?.message ?? `Backend request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function publicRequest<T>(path: string, options?: JsonRequestOptions): Promise<T> {
  return request<T>(path, options);
}

export function authRequest<T>(
  path: string,
  token: string,
  options?: JsonRequestOptions,
): Promise<T> {
  if (!token) {
    throw new Error('A token is required for this request');
  }
  return request<T>(path, options, token);
}

export function getBackendHealth(): Promise<HealthResponse> {
  return publicRequest<HealthResponse>('/health');
}

export function login(payload: LoginPayload): Promise<AuthResponse> {
  return publicRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: payload,
  });
}

export function register(payload: RegisterPayload): Promise<RegisterResponse> {
  return publicRequest<RegisterResponse>('/register/register', {
    method: 'POST',
    body: payload,
  });
}

export function createLeaveRequest(
  token: string,
  payload: LeaveRequestPayload,
): Promise<unknown> {
  return authRequest('/request/leave-requests', token, {
    method: 'POST',
    body: payload,
  });
}

export function getMyLeaveRequests(token: string): Promise<unknown[]> {
  return authRequest<unknown[]>('/request/leave-requests', token);
}

export function getMyProfile(token: string): Promise<MemberProfile> {
  return authRequest<MemberProfile>('/members/api/v1/members/me', token);
}

export function getHomeEvents(token: string, limit = 20): Promise<HomeEvent[]> {
  return authRequest<HomeEvent[]>(`/event/events?limit=${limit}`, token);
}

export function getUnreadNotificationCount(token: string): Promise<UnreadNotificationCount> {
  return authRequest<UnreadNotificationCount>(
    '/notification/api/v1/notifications/unread-count',
    token,
  );
}
