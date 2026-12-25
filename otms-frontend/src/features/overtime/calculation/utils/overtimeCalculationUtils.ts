export const calculationStatuses = [
  "PENDING_ATTENDANCE",
  "PENDING_VERIFICATION",
  "PENDING_SALARY",
  "CALCULATED",
  "FAILED",
  "CANCELLED",
  "LOCKED",
] as const;

export const jobStatuses = [
  "PENDING",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
] as const;


const STATUS_LABELS: Record<string, string> = {
  PENDING_ATTENDANCE: "Pending Attendance",
  PENDING_VERIFICATION: "Pending Verification",
  PENDING_SALARY: "Pending Salary",
  CALCULATED: "Calculated",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  LOCKED: "Locked",
  PENDING: "Pending",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ??
    status.replace(/_/g, " ");
}


export function duration(
  minutes: number | null | undefined,
): string {

  if (minutes == null || !Number.isFinite(minutes)) {
    return "-";
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}m`;
}


const currencyFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  },
);

export function money(
  amount: number | null | undefined,
): string {

  if (amount == null || !Number.isFinite(amount)) {
    return "-";
  }

  return currencyFormatter.format(amount);
}

export function errorMessage(error: unknown): string {

  const apiError = error as {
    response?: {
      data?: {
        message?: string;
      };
    };
    message?: string;
  };

  return (
    apiError?.response?.data?.message ??
    apiError?.message ??
    "Request failed"
  );
}