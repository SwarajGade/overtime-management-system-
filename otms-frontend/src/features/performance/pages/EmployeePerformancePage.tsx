import { useState } from "react";
import { Alert, Box, Button, MenuItem, Tab, Tabs, TextField, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import PerformanceFilters from "../components/summary/PerformanceFilters";
import EmployeePerformanceTable from "../components/summary/EmployeePerformanceTable";
import EmployeePerformanceSummaryCards from "../components/employee/PerformanceSummaryCards";
import PerformanceCriteriaPage from "./PerformanceCriteriaPage";
import { useEmployeePerformance } from "../hooks/useEmployeePerformance";
import { usePerformanceMutations } from "../hooks/usePerformanceMutations";
import { departments, initialFilters, previewEmployees } from "../utils/performanceUtils";
export default function EmployeePerformancePage() {
  const [filters, setFilters] = useState({ ...initialFilters });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<number | "">("");
  const [tab, setTab] = useState(0);
  const navigate = useNavigate();
  const rows = useEmployeePerformance(filters);
  const { createDraft } = usePerformanceMutations();
  const filtered = rows.filter((row) => (!status || row.status === status) && [row.employeeName, row.employeeCode, row.departmentName].some((value) => value.toLowerCase().includes(search.trim().toLowerCase())));
  const selectable = previewEmployees.filter((e) => filters.departmentId == null || e.departmentId === filters.departmentId);
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
    <Typography variant="h5" sx={{ fontWeight: 700 }}>Employee Performance</Typography>
    <Alert severity="info">Demo preview — synthetic data only. Drafts are stored in memory and reset on refresh. Real authorization and persistence are not connected.</Alert>
    <Tabs value={tab} onChange={(_, next: number) => setTab(next)} variant="scrollable" scrollButtons="auto"><Tab label="Evaluations" /><Tab label="Criteria preview" /></Tabs>
    {tab === 0 ? <>
      <PerformanceFilters filters={filters} departments={departments} onChange={(value) => { setFilters(value); setSelected(""); }} />
      <EmployeePerformanceSummaryCards rows={rows} />
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
        <TextField size="small" label="Search employees" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ minWidth: 200 }} />
        <TextField select size="small" label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 150 }}>
          <MenuItem value="">All statuses</MenuItem><MenuItem value="DRAFT">Draft</MenuItem><MenuItem value="PENDING_APPROVAL">Pending approval</MenuItem><MenuItem value="APPROVED">Approved</MenuItem>
        </TextField>
        <Box sx={{ flexGrow: 1 }} />
        <TextField select size="small" label="Demo employee" value={selected} onChange={(e) => setSelected(e.target.value === "" ? "" : Number(e.target.value))} sx={{ minWidth: 200 }}>
          <MenuItem value="">Select employee</MenuItem>{selectable.map((e) => <MenuItem key={e.id} value={e.id}>{e.code} - {e.name}</MenuItem>)}
        </TextField>
        <Button variant="contained" disabled={selected === ""} onClick={() => { if (selected !== "") { const id = createDraft(selected, filters.month, filters.year); if (id !== null) navigate(`/performance/employee/${id}/report`); } }}>Open / create demo draft</Button>
      </Box>
      <EmployeePerformanceTable rows={filtered} onView={(r) => navigate(`/performance/employee/${r.id}/report`)} />
    </> : <PerformanceCriteriaPage />}
  </Box>;
}
