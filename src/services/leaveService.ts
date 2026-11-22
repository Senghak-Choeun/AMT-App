import { authRequest } from '@/services/apiClient';
import type { LeaveRequest, LeaveRequestPayload, ListQuery } from '@/features/requests/requestTypes';

const BASE = '/request/leave-requests';

export function createLeaveRequest(token: string, payload: LeaveRequestPayload): Promise<LeaveRequest> {
  return authRequest<LeaveRequest>(BASE, token, { method: 'POST', data: payload });
}

export function listLeaveRequests(token: string, query: ListQuery = {}): Promise<LeaveRequest[]> {
  return authRequest<LeaveRequest[]>(BASE, token, { params: query });
}

export function getLeaveRequest(token: string, id: string): Promise<LeaveRequest> {
  return authRequest<LeaveRequest>(`${BASE}/${encodeURIComponent(id)}`, token);
}

export function updateLeaveRequest(token: string, id: string, payload: LeaveRequestPayload): Promise<LeaveRequest> {
  return authRequest<LeaveRequest>(`${BASE}/${encodeURIComponent(id)}`, token, { method: 'PATCH', data: payload });
}

export function cancelLeaveRequest(token: string, id: string): Promise<LeaveRequest> {
  return authRequest<LeaveRequest>(`${BASE}/${encodeURIComponent(id)}/cancel`, token, { method: 'PATCH' });
}
