import EmployeePerformanceTable from "../summary/EmployeePerformanceTable";
import type { EmployeePerformanceSummary } from "../../types/performanceSummary.types";
export default function DepartmentEmployeeTable({ rows, onView }: { rows: EmployeePerformanceSummary[]; onView?: (row: EmployeePerformanceSummary) => void }) {
  return <EmployeePerformanceTable title="Department Employees" rows={rows} onView={onView} />;
}
