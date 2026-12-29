import { useState } from "react";
import { Alert, Box, Tab, Tabs, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import type { GridPaginationModel } from "@mui/x-data-grid";
import PerformanceFilters from "../components/summary/PerformanceFilters";
import PerformanceSummaryCards from "../components/summary/PerformanceSummaryCards";
import EmployeePerformanceTable from "../components/summary/EmployeePerformanceTable";
import DepartmentPerformanceTable from "../components/summary/DepartmentPerformanceTable";
import PerformanceCharts from "../components/summary/PerformanceCharts";
import PerformanceQueryState from "../components/common/PerformanceQueryState";
import DepartmentPerformancePage from "./DepartmentPerformancePage";
import { usePerformanceSummary } from "../hooks/usePerformanceSummary";
import { usePerformanceAccess } from "../hooks/usePerformanceAccess";
import { currentFilters } from "../utils/performanceUtils";
export default function PerformanceSummaryPage() {
  const [filters, setFilters] = useState(currentFilters);
  const [pagination, setPagination] = useState<GridPaginationModel>({ page: 0, pageSize: 25 });
  const [tab, setTab] = useState(0);
  const query = usePerformanceSummary(filters, pagination.page, pagination.pageSize);
  const access = usePerformanceAccess();
  const navigate = useNavigate();
  const data = query.isError ? undefined : query.data;
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
    <Typography variant="h5" sx={{ fontWeight: 700 }}>Performance Summary</Typography>
    {!access.summary ? <Alert severity="warning">Performance summary permission is required.</Alert> : <>
      <PerformanceFilters filters={filters} departments={data?.departmentOptions ?? (filters.departmentId ? [{ id: filters.departmentId, name: "Selected department" }] : [])}
        onChange={value => { setFilters(value); setPagination(p => ({ ...p, page: 0 })); }} />
      <Tabs value={tab} onChange={(_, next: number) => setTab(next)} variant="scrollable" scrollButtons="auto"><Tab label="Overview" /><Tab label="Department Performance" /></Tabs>
      <PerformanceQueryState loading={query.isPending} error={query.error} retry={() => void query.refetch()} />
      {data && (tab === 0 ? <>
        <PerformanceSummaryCards summary={data.summary} />
        <Typography variant="caption" color="text.secondary">Counts include drafts; employees without records are based on the current scoped roster, not a historical roster.</Typography>
        <PerformanceCharts data={data} />
        <DepartmentPerformanceTable rows={data.departmentRows} />
        <EmployeePerformanceTable rows={data.employeePage.content} total={data.employeePage.totalElements}
          pagination={pagination} onPaginationChange={setPagination} loading={query.isFetching}
          onView={access.employee ? row => navigate(`/performance/employee/${row.id}/report`) : undefined} />
      </> : <DepartmentPerformancePage filters={filters} />)}
    </>}
  </Box>;
}
