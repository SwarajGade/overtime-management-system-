import { useSyncExternalStore } from "react";
import type { EmployeePerformanceRecord } from "../types/employeePerformance.types";
import type { PerformanceCriterion } from "../types/performanceCriteria.types";
import { initialCriteria, initialRecords, newPreviewRecord, previewEmployees } from "../utils/performanceUtils";

interface PreviewState {
  records: EmployeePerformanceRecord[];
  criteria: PerformanceCriterion[];
}

// In-memory UI preview. Never sends requests, stores real employee data or persists approval decisions.
let state: PreviewState = { records: initialRecords, criteria: initialCriteria };
const listeners = new Set<() => void>();
const getSnapshot = () => state;
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function publish(next: PreviewState) {
  state = next;
  listeners.forEach((listener) => listener());
}
export function usePerformancePreviewState() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
export function usePerformanceMutations() {
  return {
    createDraft(employeeId: number, month: number, year: number) {
      const existing = state.records.find((r) => r.employeeId === employeeId && r.month === month && r.year === year);
      if (existing) return existing.id;
      const employee = previewEmployees.find((e) => e.id === employeeId);
      if (!employee || !Number.isInteger(month) || month < 1 || month > 12 || year < 1) return null;
      const id = Math.max(0, ...state.records.map((r) => r.id)) + 1;
      const record = newPreviewRecord(employee, month, year, state.criteria, id);
      publish({ ...state, records: [...state.records, record] });
      return id;
    },
    saveDraft(record: EmployeePerformanceRecord) {
      const existing = state.records.find((r) => r.id === record.id);
      if (!existing || existing.status !== "DRAFT" || record.status !== "DRAFT") return false;
      if (record.scores.some((s) => !Number.isFinite(s.scoredMarks) || s.scoredMarks < 0 || s.scoredMarks > s.marks ||
        (s.achievedValue !== null && !Number.isFinite(s.achievedValue)))) return false;
      publish({ ...state, records: state.records.map((r) => r.id === record.id ? record : r) });
      return true;
    },
    saveCriterion(criterion: PerformanceCriterion) {
      if (!criterion.code.trim() || !criterion.name.trim() || !Number.isFinite(criterion.maximumMarks) || criterion.maximumMarks < 0 ||
        (criterion.defaultNorm !== null && !Number.isFinite(criterion.defaultNorm))) return false;
      if (state.criteria.some((c) => c.id !== criterion.id && c.code.toUpperCase() === criterion.code.toUpperCase())) return false;
      const id = criterion.id || Math.max(0, ...state.criteria.map((c) => c.id)) + 1;
      const item = { ...criterion, id };
      const exists = state.criteria.some((c) => c.id === id);
      publish({ ...state, criteria: exists ? state.criteria.map((c) => c.id === id ? item : c) : [...state.criteria, item] });
      return true;
    },
  };
}
