import { Box } from "@mui/material";
import type { DepartmentPerformanceSummary, EmployeePerformanceSummary } from "../../types/performanceSummary.types";
import type { EmployeePerformanceRecord } from "../../types/employeePerformance.types";
import DepartmentScoreChart from "../department/DepartmentScoreChart";
import PerformanceDistributionChart from "./PerformanceDistributionChart";
import CriteriaPerformanceChart from "./CriteriaPerformanceChart";
export default function PerformanceCharts({ departments, employees, records }: {
  departments: DepartmentPerformanceSummary[]; employees: EmployeePerformanceSummary[]; records: EmployeePerformanceRecord[];
}) {
  return <Box sx={{ display: "grid", gridTemplateColumns: "1fr", gap: 2 }}>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" }, gap: 2 }}>
      <DepartmentScoreChart rows={departments} /><PerformanceDistributionChart rows={employees} />
    </Box>
    <CriteriaPerformanceChart records={records} />
  </Box>;
}
