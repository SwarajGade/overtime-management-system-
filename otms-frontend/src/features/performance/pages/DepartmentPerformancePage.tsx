import { Box } from "@mui/material";
import type { PerformanceSummaryFilters, EmployeePerformanceSummary } from "../types/performanceSummary.types";
import { useDepartmentPerformance } from "../hooks/useDepartmentPerformance";
import DepartmentSummaryCard from "../components/department/DepartmentSummaryCard";
import DepartmentEmployeeTable from "../components/department/DepartmentEmployeeTable";
import DepartmentScoreChart from "../components/department/DepartmentScoreChart";
export default function DepartmentPerformancePage({ filters, onView }: { filters: PerformanceSummaryFilters; onView?: (row: EmployeePerformanceSummary) => void }) {
  const departments = useDepartmentPerformance(filters);
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" }, gap: 2 }}>
      {departments.map((department) => <DepartmentSummaryCard key={department.id} department={department} />)}
    </Box>
    <DepartmentScoreChart rows={departments} />
    <DepartmentEmployeeTable rows={departments.flatMap((department) => department.employees)} onView={onView} />
  </Box>;
}
