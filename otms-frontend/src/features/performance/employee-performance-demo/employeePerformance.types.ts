export interface PerformancePeriod {
  id: string;
  period?: string;
  workingDays?: number;
  production?: number;
  dayAverage?: number;
  efficiency?: number;
  gradeNumber?: number;
  grade?: string;
  costPerGram?: number;
  cash?: number;
  absenteeism?: number;
}

export interface EmployeePerformanceReport {
  id: string;
  punchNo?: string;
  employeeName?: string;
  department?: string;
  year?: string;
  periods: PerformancePeriod[];
}

export type NumericMetric = Exclude<keyof PerformancePeriod, "id" | "period" | "grade">;

export const metricColumns: ReadonlyArray<{ key: NumericMetric; label: string }> = [
  { key: "workingDays", label: "Working days" },
  { key: "production", label: "Production" },
  { key: "dayAverage", label: "Day average" },
  { key: "efficiency", label: "Efficiency (%)" },
  { key: "gradeNumber", label: "Grade no." },
  { key: "costPerGram", label: "Cost per gram" },
  { key: "cash", label: "Cash" },
  { key: "absenteeism", label: "Absenteeism" },
];

// Missing metrics are not treated as zero. These are descriptive, unweighted averages.
export function average(periods: PerformancePeriod[], key: NumericMetric): number | undefined {
  const values = periods.map((period) => period[key])
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined;
}

export function efficiencyStatus(value?: number): "error" | "warning" | "success" | "default" {
  if (value === undefined || !Number.isFinite(value)) return "default";
  if (value < 90) return "error";
  if (value < 100) return "warning";
  return "success";
}
