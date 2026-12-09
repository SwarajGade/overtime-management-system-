const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function calculateOvertimeMinutes(
  startTime: string,
  endTime: string
): number | null {
  if (
    !TIME_PATTERN.test(startTime) ||
    !TIME_PATTERN.test(endTime)
  ) {
    return null;
  }

  const [startHour, startMinute] =
    startTime.split(":").map(Number);

  const [endHour, endMinute] =
    endTime.split(":").map(Number);

  const start = startHour * 60 + startMinute;
  const end = endHour * 60 + endMinute;

  if (start === end) {
    return null;
  }

  return (end - start + 1440) % 1440;
}

export function formatOvertimeMinutes(
  minutes: number
): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}m`;
}