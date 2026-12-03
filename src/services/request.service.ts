import { authRequest } from '@/services/apiClient';
import type {
  LeaveRequest,
  LeaveRequestPayload,
  ListQuery,
  ScholarshipRegistration,
  ScholarshipRegistrationPayload,
} from '@/features/requests/requestTypes';

const LEAVE_BASE = '/request/leave-requests';
const SCHOLARSHIP_BASE = '/request/pre-scholarship-registrations';

export class RequestService {
  createLeaveRequest(token: string, payload: LeaveRequestPayload): Promise<LeaveRequest> {
    return authRequest<LeaveRequest>(LEAVE_BASE, token, { method: 'POST', data: payload });
  }

  listLeaveRequests(token: string, query: ListQuery = {}): Promise<LeaveRequest[]> {
    return authRequest<LeaveRequest[]>(LEAVE_BASE, token, { params: query });
  }

  getLeaveRequest(token: string, id: string): Promise<LeaveRequest> {
    return authRequest<LeaveRequest>(`${LEAVE_BASE}/${encodeURIComponent(id)}`, token);
  }

  updateLeaveRequest(token: string, id: string, payload: LeaveRequestPayload): Promise<LeaveRequest> {
    return authRequest<LeaveRequest>(
      `${LEAVE_BASE}/${encodeURIComponent(id)}`,
      token,
      { method: 'PATCH', data: payload },
    );
  }

  cancelLeaveRequest(token: string, id: string): Promise<LeaveRequest> {
    return authRequest<LeaveRequest>(
      `${LEAVE_BASE}/${encodeURIComponent(id)}/cancel`,
      token,
      { method: 'PATCH' },
    );
  }

  createScholarshipRegistration(
    token: string,
    payload: ScholarshipRegistrationPayload,
  ): Promise<ScholarshipRegistration> {
    return authRequest<ScholarshipRegistration>(SCHOLARSHIP_BASE, token, {
      method: 'POST',
      data: payload,
    });
  }

  listScholarshipRegistrations(
    token: string,
    query: ListQuery = {},
  ): Promise<ScholarshipRegistration[]> {
    return authRequest<ScholarshipRegistration[]>(SCHOLARSHIP_BASE, token, { params: query });
  }
}

export const requestService = new RequestService();
