import type { EmployeePerformanceRecord, PerformanceEmployee, PerformanceScore } from "../types/employeePerformance.types";
import type { PerformanceCriterion } from "../types/performanceCriteria.types";
import type {
  PerformanceSummaryFilters, PerformanceDepartmentOption, PerformanceSummary,
  DepartmentPerformanceSummary, EmployeePerformanceSummary,
} from "../types/performanceSummary.types";

// Frontend preview only. These are synthetic people and manually assigned demo scores.
const now = new Date();
export const initialFilters: PerformanceSummaryFilters = {
  month: now.getMonth() + 1, year: now.getFullYear(), departmentId: null,
};

export const departments: PerformanceDepartmentOption[] = [
  { id: 1, name: "Demo Production" }, { id: 2, name: "Demo Finishing" },
];

export const previewEmployees: PerformanceEmployee[] = [
  { id: 1, code: "DEMO-001", name: "Demo Employee A", departmentId: 1, departmentName: departments[0].name },
  { id: 2, code: "DEMO-002", name: "Demo Employee B", departmentId: 1, departmentName: departments[0].name },
  { id: 3, code: "DEMO-003", name: "Demo Employee C", departmentId: 2, departmentName: departments[1].name },
  { id: 4, code: "DEMO-004", name: "Demo Employee D", departmentId: 2, departmentName: departments[1].name },
];

const template: Array<[string, string, number | null, number]> = [
  ["Overall Efficiency", "%", 100, 15],
  ["Ghat Productivity", "%", 100, 5],
  ["Setting Productivity", "%", 100, 5],
  ["FTA", "%", 95, 20],
  ["Idle Man Power", "days", 0, 10],
  ["Absenteeism", "%", 5, 5],
  ["Highest Bag Days", "days", 5, 10],
  ["Average Days", "days", 5, 10],
  ["Cell Loss", "g", 0.1, 5],
  ["Stock Turn", "", 2.5, 10],
  ["Error Made", "", null, 5],
];

export const initialCriteria: PerformanceCriterion[] = template.map(([name, unit, norm, maximumMarks], i) => ({
  id: i + 1, code: name.toUpperCase().replace(/[^A-Z0-9]+/g, "_"),
  name, description: "", unit, defaultNorm: norm, maximumMarks,
  calculationType: null, active: true, displayOrder: i + 1,
}));

export function scoreTotals(scores: PerformanceScore[]) {
  const totalMarks = scores.reduce((total, score) => total + score.marks, 0);
  const scoredMarks = scores.reduce((total, score) => total + score.scoredMarks, 0);
  return {
    totalMarks, scoredMarks,
    percentage: totalMarks > 0 ? scoredMarks / totalMarks * 100 : 0,
  };
}

export function newPreviewRecord(employee: PerformanceEmployee, month: number, year: number, criteria: PerformanceCriterion[], id: number): EmployeePerformanceRecord {
  return {
    id, employeeId: employee.id, employeeCode: employee.code, employeeName: employee.name,
    departmentId: employee.departmentId, departmentName: employee.departmentName,
    month, year, quarter: `Q${Math.ceil(month / 3)}`,
    scores: criteria.filter((c) => c.active).sort((a, b) => a.displayOrder - b.displayOrder).map((c) => ({
      criteriaId: c.id, name: c.name, unit: c.unit, normValue: c.defaultNorm,
      achievedValue: null, marks: c.maximumMarks, scoredMarks: 0, remarks: "",
    })),
    grade: null, remarks: "", status: "DRAFT",
    approvals: ["Production Manager", "Managing Director"].map((role) => ({
      role, action: "Not reviewed", approverName: null, remarks: "", actionAt: null,
    })),
  };
}

export const initialRecords = previewEmployees.slice(0, 3).map((employee, i) => {
  const row = newPreviewRecord(employee, initialFilters.month, initialFilters.year, initialCriteria, i + 1);
  return {
    ...row, status: i === 0 ? "APPROVED" : i === 1 ? "PENDING_APPROVAL" : "DRAFT",
    approvals: row.approvals.map((approval) => i === 0 ? {
      ...approval, action: "Approved (demo)", approverName: "Demo Approver", actionAt: now.toISOString().slice(0, 10),
    } : approval),
    scores: row.scores.map((s, index) => ({
      ...s, scoredMarks: Math.round(s.marks * (0.65 + ((i + index) % 4) * 0.1) * 100) / 100,
    })),
  };
});

export function filterRecords(records: EmployeePerformanceRecord[], filters: PerformanceSummaryFilters) {
  return records.filter((r) => r.month === filters.month && r.year === filters.year &&
    (filters.departmentId == null || r.departmentId === filters.departmentId));
}

export function employeeSummary(record: EmployeePerformanceRecord): EmployeePerformanceSummary {
  return {
    id: record.id, employeeId: record.employeeId, employeeCode: record.employeeCode,
    employeeName: record.employeeName, departmentName: record.departmentName,
    ...scoreTotals(record.scores), grade: record.grade, status: record.status,
  };
}

export function buildSummary(records: EmployeePerformanceRecord[], filters: PerformanceSummaryFilters) {
  const filtered = filterRecords(records, filters);
  const rows = filtered.map(employeeSummary);
  const workers = previewEmployees.filter((e) => filters.departmentId == null || e.departmentId === filters.departmentId);
  const average = (items: EmployeePerformanceSummary[]) =>
    items.length ? items.reduce((sum, item) => sum + item.percentage, 0) / items.length : 0;
  const summary: PerformanceSummary = {
    totalEmployees: workers.length,
    evaluatedEmployees: new Set(filtered.map((r) => r.employeeId)).size,
    pendingEvaluations: Math.max(0, workers.length - new Set(filtered.map((r) => r.employeeId)).size),
    averagePercentage: average(rows),
    highestPercentage: rows.length ? Math.max(...rows.map((r) => r.percentage)) : 0,
    approvedRecords: filtered.filter((r) => r.status === "APPROVED").length,
  };
  const departmentRows: DepartmentPerformanceSummary[] = departments
    .filter((d) => filters.departmentId === null || d.id === filters.departmentId)
    .map((d) => {
      const items = filtered.filter((r) => r.departmentId === d.id).map(employeeSummary);
      const totalEmployees = workers.filter((e) => e.departmentId === d.id).length;
      return {
        id: d.id, departmentName: d.name, totalEmployees,
        evaluatedEmployees: items.length, pendingEvaluations: Math.max(0, totalEmployees - items.length),
        averagePercentage: average(items),
      };
    });
  return { summary, rows, departmentRows, records: filtered };
}
