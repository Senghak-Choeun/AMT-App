import { authRequest } from '@/services/apiClient';

export type Room = { id: string; name: string; capacity: number };
export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type Booking = {
  id: string; room_id: string; room_name: string; user_id: string; user_email: string;
  start_at: string; end_at: string; attendees: number; purpose: string; status: BookingStatus;
  decided_by: string | null; decided_at: string | null; admin_note: string | null;
  created_at: string; updated_at: string;
};
export type BookingPayload = Pick<Booking, 'room_id' | 'start_at' | 'end_at' | 'attendees' | 'purpose'>;
const API = '/library/api/v1';
// Backend exposes student GET /rooms and GET /rooms/{id}/availability.
export const USE_MOCK_ROOMS = false;
export const USE_MOCK_AVAILABILITY = false;
const mockRooms: Room[] = Array.from({ length: 10 }, (_, i) => ({
  id: (i + 1).toString(16).padStart(24, '0'), name: `Meeting Room ${i + 1}`, capacity: i < 6 ? 6 : 12,
}));
export function getRooms(token: string): Promise<Room[]> {
  if (USE_MOCK_ROOMS) return Promise.resolve(mockRooms);
  return authRequest<Room[]>(`${API}/rooms`, token, { params: { limit: 100 } });
}
export function getTakenSlots(token: string, roomId: string, date: Date): Promise<{ start_at: string; end_at: string }[]> {
  if (USE_MOCK_AVAILABILITY) return Promise.resolve([]);
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).toISOString();
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).toISOString();
  return authRequest(`${API}/rooms/${roomId}/availability`, token, { params: { start, end } });
}
export function createBooking(token: string, payload: BookingPayload): Promise<Booking> {
  return authRequest(`${API}/bookings`, token, { method: 'POST', data: payload });
}
export function getMyBookings(token: string, options: { upcoming?: boolean; skip?: number; limit?: number } = {}): Promise<Booking[]> {
  return authRequest(`${API}/bookings/me`, token, { params: options });
}
export function cancelBooking(token: string, id: string): Promise<Booking> {
  return authRequest(`${API}/bookings/${id}/cancel`, token, { method: 'POST' });
}
