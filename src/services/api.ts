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

export type LeaveRequestPayload = {
  reason: string;
  start_date: string;
  end_date: string;
};

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:4000';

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
