import type { AssignedEmployee } from "./overtimeApi";

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(minutes: number): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(normalized % 60).padStart(2, "0")}`;
}

// export function defaultOtStart(employee: AssignedEmployee): string {
//   return minutesToTime(timeToMinutes(employee.shiftEndTime.slice(0, 5)) + employee.overtimeGraceMinutes);
// }

export function defaultOtStart(employee: AssignedEmployee): string {
  return employee.shiftEndTime.slice(0,5);
}

export function calculateEndTime(startTime: string, hours: number): string {
  return minutesToTime(timeToMinutes(startTime) + Math.round(hours * 60));
}

export function calculateOvertimeHours(startTime: string, endTime: string): number {
  return ((timeToMinutes(endTime) - timeToMinutes(startTime) + 1440) % 1440) / 60;
}

export function formatDisplayTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  return `${String(hours % 12 || 12).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function isNextDay(startTime: string, hours: number): boolean {
  return timeToMinutes(startTime) + Math.round(hours * 60) >= 1440;
}