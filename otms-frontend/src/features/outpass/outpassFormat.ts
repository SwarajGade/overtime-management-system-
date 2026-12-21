export function formatOutpassTime(value: string | null): string {
  return value ? new Date(value).toLocaleString() : "—";
}

export function formatOutpassMinutes(value: number | null): string {
  return value == null ? "—" : `${value} min`;
}

export function dateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getOutpassStartDate(): string {
  const date = new Date();
  date.setDate(date.getDate() - 14);
  return dateInput(date);
}

export function getOutpassStatusColor(status: string) {
  switch (status) {
    case "APPROVED":
    case "VERIFIED":
    case "COMPLETED":
      return "success" as const;
    case "PENDING_APPROVAL":
      return "warning" as const;
    case "EXITED":
      return "info" as const;
    case "REJECTED":
    case "CANCELLED":
      return "error" as const;
    default:
      return "default" as const;
  }
}

export function downloadOutpassReport(blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "outpass-report.xlsx";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
