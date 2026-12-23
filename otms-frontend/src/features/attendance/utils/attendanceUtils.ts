import dayjs from "dayjs";

import type {
    EmployeeAttendanceStatus,
} from "../types/attendanceTypes";

export const ATTENDANCE_STATUS_LABELS: Record<
  EmployeeAttendanceStatus,
  string
> = {
  COMPLETE: "Complete",
  MISSING_PUNCH: "Missing Punch",
  NO_PUNCH: "No Punch",
  REVIEW_REQUIRED: "Review Required",
};

export const ATTENDANCE_STATUS_COLORS = {
  COMPLETE: "success",
  MISSING_PUNCH: "warning",
  NO_PUNCH: "error",
  REVIEW_REQUIRED: "secondary",
} as const;

export function formatAttendanceDate(
  value: string | null,
): string {
  if (!value) return "—";

  const date = dayjs(value);

  return date.isValid()
    ? date.format("DD MMM YYYY")
    : "—";
}

export function formatPunchTime(
  value: string | null,
): string {
  return value ? value.slice(0, 5) : "—";
}

export function formatDuration(
  minutes: number | null,
): string {
  if (minutes === null || minutes < 0) return "—";

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  return `${hours}h ${remaining}m`;
}

export function formatImportedAt(
  value: string | null,
): string {
  if (!value) return "—";

  return dayjs(value).format("DD MMM YYYY, hh:mm A");
}

export function downloadAttendanceFile(
  blob: Blob,
): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download =
    `employee-attendance-${dayjs().format("YYYY-MM-DD")}.xlsx`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}