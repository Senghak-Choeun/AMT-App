import { authRequest } from '@/services/apiClient';
import type { ScholarshipRegistration, ScholarshipRegistrationPayload, ListQuery } from '@/features/requests/requestTypes';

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
