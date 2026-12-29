import { useState } from "react";
import { Alert, Box, Tab, Tabs, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useAccess } from "../../auth/hooks/useAccess";
import PerformanceFilters from "../components/summary/PerformanceFilters";
import PerformanceSummaryCards from "../components/summary/PerformanceSummaryCards";
import DepartmentPerformanceTable from "../components/summary/DepartmentPerformanceTable";
import EmployeePerformanceTable from "../components/summary/EmployeePerformanceTable";
import PerformanceCharts from "../components/summary/PerformanceCharts";
import PerformanceExportButtons from "../components/common/PerformanceExportButtons";
import DepartmentPerformancePage from "./DepartmentPerformancePage";
import { usePerformanceSummary } from "../hooks/usePerformanceSummary";
import { departments, initialFilters } from "../utils/performanceUtils";
import { downloadPerformanceCsv } from "../utils/performanceExportUtils";
export default function PerformanceSummaryPage() {
    const [filters, setFilters] = useState({ ...initialFilters });
    const [tab, setTab] = useState(0);
    const data = usePerformanceSummary(filters);
    const navigate = useNavigate();
    const access = useAccess();
    const canViewEmployee = access.data?.permissions.includes("PERFORMANCE_EMPLOYEE") ?? false;
    return <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>Performance Summary</Typography>
            <PerformanceExportButtons onExport={() => downloadPerformanceCsv("demo-performance-summary.csv", ["Code", "Employee", "Department", "Total", "Scored", "Percentage", "Grade", "Status"], data.rows.map((r) => [r.employeeCode, r.employeeName, r.departmentName, r.totalMarks, r.scoredMarks, r.percentage.toFixed(2), r.grade, r.status]))} />
        </Box>
        <Alert severity="info">Demo preview — synthetic data only. All changes reset on page refresh. No backend performance API is connected.</Alert>
        <PerformanceFilters filters={filters} departments={departments} onChange={setFilters} />
        <Tabs value={tab} onChange={(_, next: number) => setTab(next)} variant="scrollable" scrollButtons="auto"><Tab label="Overview" /><Tab label="Department Performance" /></Tabs>
        {tab === 0 ? <>
            <PerformanceSummaryCards summary={data.summary} />
            <PerformanceCharts departments={data.departmentRows} employees={data.rows} records={data.records} />
            <DepartmentPerformanceTable rows={data.departmentRows} />
            <EmployeePerformanceTable rows={data.rows} onView={canViewEmployee ? (row) => navigate(`/performance/employee/${row.id}/report`) : undefined} />
        </> : <DepartmentPerformancePage filters={filters} onView={canViewEmployee ? (row) => navigate(`/performance/employee/${row.id}/report`) : undefined} />}
    </Box>;
}
