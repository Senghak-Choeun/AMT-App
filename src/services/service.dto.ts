import type { LeaveRequest, ListQuery, ScholarshipRegistration, ScholarshipRegistrationPayload } from '@/features/requests/requestTypes';

export type HomeNewsItem = {
  id: string;
  title: string;
  description: string;
  dateLabel: string;
  hasAttachments: boolean;
};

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
    mobile: string;
    role: 'user' | 'admin';
  };
};
export type RegistrationProfile = { name: string; emailid: string; mobile: string };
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
  date_of_birth_address: string | null;
  current_address: string | null;
  profile_image: string | null;
  identity_status: 'unverified' | 'pending' | 'verified' | 'rejected';
  is_verified: boolean;
  identity_document_id: string | null;
  created_at: string;
  updated_at: string;
};

export type IdentitySubmission = {
  full_name: string;
  phone: string;
  date_of_birth: string;
  date_of_birth_address: string;
  current_address: string;
  member_document_id?: string;
  member_document_ids?: string[];
};

export type MemberProfileUpdate = Partial<Pick<MemberProfile, 'full_name' | 'phone' | 'address' | 'date_of_birth' | 'date_of_birth_address' | 'current_address' | 'profile_image'>>;

export type ChangePasswordPayload = {
  currentPassword: string;
  newPassword: string;
};
export type ChangePasswordResponse = { message: string };
export type ForgotPasswordPayload = { emailid: string };
export type ForgotPasswordResponse = { message: string };
export type DocumentAsset = { uri: string; name: string; mimeType?: string | null; file?: Blob };
export type NotificationListQuery = { skip?: number; limit?: number; type?: string; read?: boolean; since?: string };
export type HomeScreenData = { profile: MemberProfile; events: HomeEvent[]; unreadCount: number };
export type { LeaveRequest, ListQuery, ScholarshipRegistration, ScholarshipRegistrationPayload };

export type ChangePasswordResponse = {
  message: string;
};

export type ForgotPasswordPayload = {
  emailid: string;
};

export type ForgotPasswordResponse = {
  message: string;
};

export type MemberDocument = {
  id: string;
  user_id: string;
  title: string;
  doc_type: string;
  description: string | null;
  original_filename: string;
  content_type: string;
  size_bytes: number;
  document_date: string | null;
  uploaded_at: string;
  download_url: string;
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

export type HomeScreenData = {
  profile: MemberProfile;
  events: HomeEvent[];
  unreadCount: number | null;
  errors: string[];
};

export type DocumentAsset = {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
};

export type UnreadNotificationCount = {
  unreadCount: number;
};

export type AppNotification = {
  id: string;
  eventId: string;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  expiresAt: string | null;
  readAt: string | null;
};

export type NotificationPreference = {
  userId: string;
  inAppEnabled: boolean;
  mutedTypes: string[];
};

export type NotificationListQuery = {
  skip?: number;
  limit?: number;
  type?: string;
  since?: string;
  read?: boolean;
};
