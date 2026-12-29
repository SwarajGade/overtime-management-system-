import axios from "axios";
import type { PerformanceSummaryFilters } from "../types/performanceSummary.types";
import type { PerformanceScore, SavedScore, ScoreInput } from "../types/employeePerformance.types";
import type { PerformanceCriterion } from "../types/performanceCriteria.types";
export function currentFilters(): PerformanceSummaryFilters {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear(), departmentId: null };
}
export function validDecimal(n: number): boolean {
  return Number.isFinite(n) && n >= 0 && n <= 99_999_999.99 && Math.abs(n * 100 - Math.round(n * 100)) < 0.00001;
}
export function validateScores(scores: SavedScore[]): boolean {
  return scores.length > 0 && scores.length <= 200 && new Set(scores.map(s => s.criteriaId)).size === scores.length
    && scores.every(s => validDecimal(s.marks) && validDecimal(s.scoredMarks) && s.scoredMarks <= s.marks
      && (s.achievedValue == null || validDecimal(s.achievedValue)) && (s.remarks?.length ?? 0) <= 500)
    && scores.reduce((sum, s) => sum + Math.round(s.marks * 100), 0) > 0
    && scores.reduce((sum, s) => sum + Math.round(s.marks * 100), 0) <= 9_999_999_999;
}
export function scoreTotals(scores: SavedScore[]) {
  const max = scores.reduce((sum, s) => sum + Math.round(s.marks * 100), 0);
  const awarded = scores.reduce((sum, s) => sum + Math.round((Number.isFinite(s.scoredMarks) ? s.scoredMarks : 0) * 100), 0);
  return { totalMarks: max / 100, scoredMarks: awarded / 100, percentage: max ? Math.round(awarded * 10000 / max) / 100 : 0 };
}
export function scoreInputs(scores: SavedScore[]): ScoreInput[] {
  return scores.map(({ criteriaId, achievedValue, scoredMarks, remarks }) => ({ criteriaId, achievedValue, scoredMarks, remarks }));
}
export function initialScores(criteria: PerformanceCriterion[]): PerformanceScore[] {
  return criteria.map(c => ({ criteriaId: c.id, name: c.name, unit: c.unit, normValue: c.defaultNorm,
    marks: c.maximumMarks, achievedValue: null, scoredMarks: NaN, remarks: null }));
}
export function errorStatus(error: unknown): number | undefined { return axios.isAxiosError(error) ? error.response?.status : undefined; }
export function performanceError(error: unknown): string {
  const status = errorStatus(error);
  if (status === 403) return "You do not have permission for this operation.";
  if (status === 404) return "The requested record is unavailable or outside your access.";
  if (status === 409) return "The record already exists or has changed. Reload before trying again.";
  if (axios.isAxiosError(error)) {
    const message: unknown = error.response?.data?.message;
    return typeof message === "string" && status != null && status < 500 ? message : "Performance request failed. Check the backend and try again.";
  }
  return "Performance request failed. Please try again.";
}
