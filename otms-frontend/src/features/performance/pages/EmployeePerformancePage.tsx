import { useState } from "react";
import { Alert, Box, Button, MenuItem, Tabs, Tab, TextField, Typography } from "@mui/material";
import type { GridPaginationModel } from "@mui/x-data-grid";
import { useNavigate } from "react-router-dom";
import PerformanceFilters from "../components/summary/PerformanceFilters";
import EmployeePerformanceTable from "../components/summary/EmployeePerformanceTable";
import PerformanceCriteriaPage from "./PerformanceCriteriaPage";
import CreateEvaluationDialog from "../components/employee/CreateEvaluationDialog";
import PerformanceReviewQueue from "../components/employee/PerformanceReviewQueue";
import PerformanceQueryState from "../components/common/PerformanceQueryState";
import { useEmployeePerformance } from "../hooks/useEmployeePerformance";
import { usePerformanceAccess } from "../hooks/usePerformanceAccess";
import { usePerformanceSummary } from "../hooks/usePerformanceSummary";
import { currentFilters } from "../utils/performanceUtils";
export default function EmployeePerformancePage() {
  const [filters, setFilters] = useState(currentFilters);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [tab, setTab] = useState("evaluations");
  const [creating, setCreating] = useState(false);
  const [pagination, setPagination] = useState<GridPaginationModel>({ page: 0, pageSize: 25 });
  const access = usePerformanceAccess();
  const selectedTab = (tab === "review" && !access.review) || (tab === "criteria" && !access.criteria) ? "evaluations" : tab;
  const query = useEmployeePerformance(filters, search, status, pagination.page, pagination.pageSize, selectedTab === "evaluations");
  const options = usePerformanceSummary({ ...filters, departmentId: null }, 0, 1, selectedTab !== "criteria");
  const navigate = useNavigate();
  const data = query.isError ? undefined : query.data;
  const departmentOptions = access.summary && !options.isError ? (options.data?.departmentOptions ?? (filters.departmentId ? [{ id: filters.departmentId, name: "Selected department" }] : [])) : undefined;
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
    <Typography variant="h5" sx={{ fontWeight: 700 }}>Employee Performance</Typography>
    {!access.employee ? <Alert severity="warning">Employee performance permission is required.</Alert> : <>
      <Tabs value={selectedTab} onChange={(_, v: string) => setTab(v)} variant="scrollable" scrollButtons="auto">
        <Tab value="evaluations" label="Evaluations" />
        {access.review && <Tab value="review" label="Pending approvals" />}
        {access.criteria && <Tab value="criteria" label="Criteria management" />}
      </Tabs>
      {selectedTab !== "criteria" && <PerformanceFilters filters={filters} departments={departmentOptions} onChange={v => { setFilters(v); setPagination(p => ({ ...p, page: 0 })); }} />}
      {selectedTab === "evaluations" && <>
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
          <TextField size="small" label="Search employees" value={search} onChange={e => { setSearch(e.target.value); setPagination(p => ({ ...p, page: 0 })); }} sx={{ minWidth: 220 }} />
          <TextField select size="small" label="Status" value={status} onChange={e => { setStatus(e.target.value); setPagination(p => ({ ...p, page: 0 })); }} sx={{ minWidth: 180 }}>
            <MenuItem value="">All statuses</MenuItem>{["DRAFT","PENDING_APPROVAL","APPROVED","REJECTED"].map(s => <MenuItem key={s} value={s}>{s.replace(/_/g," ")}</MenuItem>)}
          </TextField>
          <Box sx={{ flexGrow: 1 }} />
          {access.create && <Button variant="contained" onClick={() => setCreating(true)}>New evaluation</Button>}
        </Box>
        <PerformanceQueryState loading={query.isPending} error={query.error} retry={() => void query.refetch()} />
        {data && <EmployeePerformanceTable rows={data.content} total={data.totalElements} pagination={pagination} onPaginationChange={setPagination} loading={query.isFetching} onView={row => navigate(`/performance/employee/${row.id}/report`)} />}
      </>}
      {selectedTab === "review" && <PerformanceReviewQueue key={JSON.stringify(filters)} filters={filters} />}
      {selectedTab === "criteria" && <PerformanceCriteriaPage />}
      {creating && access.create && <CreateEvaluationDialog filters={filters} onClose={() => setCreating(false)} onCreated={id => { setCreating(false); navigate(`/performance/employee/${id}/report`); }} />}
    </>}
  </Box>;
}
