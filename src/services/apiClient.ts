import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import Constants from 'expo-constants';

const expoHost = Constants.expoConfig?.hostUri?.split(':')[0];
export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL ??
  (expoHost ? `http://${expoHost}:4000` : 'http://127.0.0.1:4000')
).replace(/\/$/, '');

export function getGatewayAssetUrl(assetUrl: string): string {
  const parsed = new URL(assetUrl, API_BASE_URL);
  const uploadPath = parsed.pathname.match(/\/uploads\/events\/[^/]+$/)?.[0];
  if (!uploadPath) return parsed.toString();

  const gatewayBase = API_BASE_URL.replace(/\/$/, '');
  return `${gatewayBase}/event${uploadPath}`;
}

export type ApiRequestConfig = AxiosRequestConfig & {
  token?: string;
};

let authTokenProvider: (() => string | null | undefined) | null = null;

/**
 * Optional global token getter for automatic Bearer token injection
 * when a request doesn't explicitly pass a token.
 */
export function setAuthTokenProvider(provider: (() => string | null | undefined) | null): void {
  authTokenProvider = provider;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const customConfig = config as ApiRequestConfig;
  const resolvedToken = customConfig.token ?? authTokenProvider?.();

  if (resolvedToken) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${resolvedToken}`;
  }

  return config;
});

function extractApiError(err: unknown): Error {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<{ message?: string }>;
    const status = axiosErr.response?.status;
    const message =
      axiosErr.response?.data?.message ??
      axiosErr.message ??
      (status ? `Backend request failed with status ${status}` : 'Network request failed');
    return new Error(message);
  }
  return err instanceof Error ? err : new Error('Unknown API error');
}

async function request<T>(config: ApiRequestConfig): Promise<T> {
  try {
    const response = await apiClient.request<T>(config);
    return response.data;
  } catch (err) {
    throw extractApiError(err);
  }
}

export function publicRequest<T>(
  path: string,
  config: Omit<ApiRequestConfig, 'url' | 'token'> = {},
): Promise<T> {
  return request<T>({
    ...config,
    url: path,
    headers: {
      ...config.headers,
      Authorization: undefined,
    },
  });
}

export function authRequest<T>(
  path: string,
  token: string,
  config: Omit<ApiRequestConfig, 'url' | 'token'> = {},
): Promise<T> {
  if (!token) {
    throw new Error('A token is required for this request');
  }
  return request<T>({
    ...config,
    url: path,
    token,
  });
}