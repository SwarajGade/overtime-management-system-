const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

export function formatPrintDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

export function formatPrintTime(value: string): string {
  return timeFormatter.format(new Date(value));
}

export function formatPrintDuration(
  minutes?: number | null,
): string {
  if (minutes == null) {
    return "Not specified";
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return [
    hours > 0 ? `${hours} Hrs` : "",
    remainingMinutes > 0
      ? `${remainingMinutes} Mins`
      : "",
  ].filter(Boolean).join(" ") || "0 Mins";
}