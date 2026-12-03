import { API_BASE_URL, authRequest, ApiRequestError } from '@/services/apiClient';
import type { ScholarshipRegistration, ScholarshipRegistrationPayload, ListQuery } from '@/features/requests/requestTypes';
import type { UploadFileInput } from '@/features/requests/requestConfig';

const BASE = '/request/pre-scholarship-registrations';

export function createScholarshipRegistration(
  token: string,
  payload: ScholarshipRegistrationPayload,
): Promise<ScholarshipRegistration> {
  return authRequest<ScholarshipRegistration>(BASE, token, { method: 'POST', data: payload });
}

export function listScholarshipRegistrations(
  token: string,
  query: ListQuery = {},
): Promise<ScholarshipRegistration[]> {
  return authRequest<ScholarshipRegistration[]>(BASE, token, { params: query });
}

export async function uploadScholarshipAttachment(
  token: string,
  file: UploadFileInput,
): Promise<{ url: string; filename: string }> {
  const body = new FormData();
  if (file.file) {
    body.append('file', file.file, file.name);
  } else {
    body.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType ?? 'application/octet-stream',
    } as unknown as Blob);
  }

  // Leave Content-Type unset so fetch adds the multipart boundary on web and native.
  const response = await fetch(`${API_BASE_URL}${BASE}/attachments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body,
  });
  const result = await response.json().catch(() => null) as { url?: string; filename?: string; detail?: string } | null;
  if (!response.ok) {
    const message = typeof result?.detail === 'string' ? result.detail : `Upload failed (${response.status})`;
    throw new ApiRequestError(message, { status: response.status, detail: result?.detail });
  }
  if (!result?.url || !result.filename) throw new Error('The server returned an invalid upload response.');
  return { url: result.url, filename: result.filename };
}
