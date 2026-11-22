import type { Gender, LeaveType, RequestStatus, ScholarshipType } from './requestConfig';

export type LeaveRequestPayload = {
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  attachment_urls: string[];
};

export type LeaveRequest = LeaveRequestPayload & {
  id: string;
  student_id: string;
  student_email: string;
  status: RequestStatus;
  reviewed_by: string | null;
  review_comment: string | null;
  reviewed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ScholarshipRegistrationPayload = {
  scholarship_type: ScholarshipType;
  academic_year: string;
  full_name: string;
  date_of_birth: string;
  gender: Gender;
  phone: string;
  address: string;
  school_name: string;
  grade_level: string;
  guardian_name: string;
  guardian_phone: string;
  guardian_relationship: string;
  monthly_family_income: number | null;
  number_of_dependents: number;
  academic_average: number | null;
  achievements: string[];
  statement: string;
  document_urls: string[];
};

export type ScholarshipRegistration = ScholarshipRegistrationPayload & {
  id: string;
  student_id: string;
  student_email: string;
  status: RequestStatus;
  reviewed_by: string | null;
  review_comment: string | null;
  reviewed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ListQuery = { status?: RequestStatus; skip?: number; limit?: number };
