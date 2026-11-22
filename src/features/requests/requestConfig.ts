export const REQUEST_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

// TODO: Confirm the displayed labels with the product owner. Values match the backend enum.
export const LEAVE_TYPES = ['sick', 'personal', 'family_emergency', 'other'] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

// TODO: Confirm the displayed labels with the product owner. Values match the backend enum.
export const SCHOLARSHIP_TYPES = ['need_based', 'merit'] as const;
export type ScholarshipType = (typeof SCHOLARSHIP_TYPES)[number];

// TODO: Confirm the displayed labels with the product owner. Values match the backend enum.
export const GENDERS = ['male', 'female', 'other'] as const;
export type Gender = (typeof GENDERS)[number];

// TODO: ASSUMED, confirm with backend before changing frontend validation.
export const REQUEST_VALIDATION = {
  reasonMin: 10,
  reasonMax: 500,
  statementMin: 20,
  statementMax: 1500,
  phonePattern: /^\+?[0-9\s-]{8,15}$/,
} as const;

// TODO: ASSUMED, confirm with backend. The design displays USD.
export const INCOME_CURRENCY_SYMBOL = '$';

// TODO: ASSUMED, confirm with backend. Show the current and following school year.
export function getAcademicYears(now = new Date()): string[] {
  const year = now.getFullYear();
  return [`${year}-${year + 1}`, `${year + 1}-${year + 2}`];
}

// TODO: ASSUMED, confirm with backend. Only pending requests expose Edit and Cancel actions.
export const EDITABLE_STATUSES: readonly RequestStatus[] = ['pending'];

export type UploadFileInput = { uri: string; name: string; mimeType?: string | null };

// TODO: Replace with the approved upload API when one exists. The backend accepts URL strings only.
export async function uploadFile(file: UploadFileInput): Promise<string> {
  return `mock://attachments/${encodeURIComponent(file.name)}`;
}
