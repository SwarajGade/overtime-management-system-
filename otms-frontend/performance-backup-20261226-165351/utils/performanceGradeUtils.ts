// Grade thresholds are not yet defined: display the stored grade only.
export function gradeLabel(grade: string | null): string {
  return grade?.trim() || "—";
}

export function formatPercentage(value: number | null): string {
  return value == null || !Number.isFinite(value) ? "—" : `${value.toFixed(2)}%`;
}
