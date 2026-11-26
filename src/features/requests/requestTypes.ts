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
  consent_accepted: boolean;
  application_details: ScholarshipApplicationDetails;
};

export type ScholarshipFamilyMember = {
  name: string;
  relationship: string;
  age: number | null;
  occupation: string;
  monthly_income: number | null;
};

export type ScholarshipAcademicRecord = {
  school_year: string;
  school_name: string;
  grade_level: string;
  subject: string;
  score: number | null;
};

export type ScholarshipApplicationDetails = {
  personal: {
    khmer_name: string;
    national_id: string;
    province: string;
    district: string;
    commune: string;
    village: string;
    marital_status: string;
    photo_url: string | null;
  };
  family_members: ScholarshipFamilyMember[];
  parents: {
    father_name: string;
    father_occupation: string;
    father_phone: string;
    father_status: string;
    mother_name: string;
    mother_occupation: string;
    mother_phone: string;
    mother_status: string;
    lives_with_parent: boolean | null;
    receives_parent_support: boolean | null;
  };
  education: {
    school_type: string;
    school_province: string;
    school_district: string;
    study_program: string;
    intended_major: string;
    graduation_year: string;
  };
  academic_records: ScholarshipAcademicRecord[];
  questionnaire: {
    previously_received_scholarship: boolean | null;
    willing_to_maintain_academic_standing: boolean | null;
    financial_need: string;
    career_goal: string;
  };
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
