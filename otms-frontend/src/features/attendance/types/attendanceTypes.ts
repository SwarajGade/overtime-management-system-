export type EmployeeAttendanceStatus =
  | "COMPLETE"
  | "MISSING_PUNCH"
  | "NO_PUNCH"
  | "REVIEW_REQUIRED";

export interface EmployeeAttendance {
  id: number;
  employeeId: number | null;
  employeeName: string;
  departmentId: number;
  departmentName: string;
  attendanceDate: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  workingMinutes: number | null;
  status: EmployeeAttendanceStatus;
  importedBy: number;
  importedAt: string;
  updatedBy?: number | null;
  updatedAt?: string | null;
}

export interface AttendanceFilters {
  fromDate?: string;
  toDate?: string;
  employeeId?: number;
  departmentId?: number;
  search?: string;
  status?: EmployeeAttendanceStatus;
}

export interface AttendancePageRequest extends AttendanceFilters {
  page: number;
  size: number;
}

export interface AttendancePage {
  content: EmployeeAttendance[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface AttendanceSummary {
  totalRecords: number;
  completePunches: number;
  missingPunches: number;
  noPunches: number;
  reviewRequired: number;
}

export interface AttendancePreviewRow {
  reportRow: number;
  name: string;
  employeeId: number | null;
  date: string | null;
  checkInTime: string | null;
  checkOutTime: string | null;
  issue: string | null;
}

export interface AttendancePreview {
  totalRows: number;
  readyRows: number;
  reviewRows: number;
  page: number;
  pageSize: number;
  rows: AttendancePreviewRow[];
}

export interface AttendanceImportResult {
  saved: number;
  alreadyRecorded: number;
  skipped: number;
}

export interface AttendanceApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface UpdateEmployeeAttendanceRequest {
  checkInTime: string | null;
  checkOutTime: string | null;
}