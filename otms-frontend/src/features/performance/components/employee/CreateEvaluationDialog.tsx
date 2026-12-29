import { useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField, Typography } from "@mui/material";
import type { PerformanceSummaryFilters } from "../../types/performanceSummary.types";
import type { PerformanceEmployee, PerformanceScore } from "../../types/employeePerformance.types";
import type { PerformanceCriterion } from "../../types/performanceCriteria.types";
import { useCandidates } from "../../hooks/useEmployeePerformance";
import { usePerformanceCriteria } from "../../hooks/usePerformanceCriteria";
import { usePerformanceMutations } from "../../hooks/usePerformanceMutations";
import { initialScores, performanceError, scoreInputs, validateScores } from "../../utils/performanceUtils";
import PerformanceQueryState from "../common/PerformanceQueryState";
import PerformanceCriteriaTable from "./PerformanceCriteriaTable";
import PerformanceScoreSummary from "./PerformanceScoreSummary";
import PerformanceRemarks from "./PerformanceRemarks";

function CreateScores({ employee, filters, criteria, onCreated, onCancel }: { employee: PerformanceEmployee; filters: PerformanceSummaryFilters; criteria: PerformanceCriterion[]; onCreated: (id: number) => void; onCancel: () => void }) {
  const [scores, setScores] = useState<PerformanceScore[]>(() => initialScores(criteria));
  const [remarks, setRemarks] = useState("");
  const { create } = usePerformanceMutations();
  const valid = validateScores(scores) && remarks.length <= 4000;
  return <>
    <Typography sx={{ fontWeight: 600 }}>{employee.employeeCode} · {employee.employeeName} · {employee.departmentName}</Typography>
    <Typography variant="body2" color="text.secondary">Enter every criterion's awarded marks explicitly, including zero where applicable.</Typography>
    {!criteria.length && <Alert severity="warning">No active criteria are configured. Ask an authorized administrator to configure them first.</Alert>}
    <PerformanceCriteriaTable scores={scores} editable={!create.isPending} onChange={setScores} />
    <PerformanceScoreSummary draft={scores} />
    <PerformanceRemarks value={remarks} editable={!create.isPending} onChange={setRemarks} />
    {create.isError && <Alert severity="error">{performanceError(create.error)}</Alert>}
    <DialogActions sx={{ px: 0 }}>
      <Button disabled={create.isPending} onClick={onCancel}>Back</Button>
      <Button variant="contained" disabled={!valid || create.isPending} onClick={() => {
        create.mutate({ employeeId: employee.id, month: filters.month, year: filters.year, remarks, scores: scoreInputs(scores) },
          { onSuccess: result => onCreated(result.id) });
      }}>{create.isPending ? "Saving…" : "Create draft"}</Button>
    </DialogActions>
  </>;
}

export default function CreateEvaluationDialog({ filters, onClose, onCreated }: { filters: PerformanceSummaryFilters; onClose: () => void; onCreated: (id: number) => void }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [employee, setEmployee] = useState<PerformanceEmployee | null>(null);
  const [choosing, setChoosing] = useState(true);
  const query = useCandidates(search, filters.departmentId, page, choosing);
  const criteria = usePerformanceCriteria(!choosing);
  return <Dialog open fullWidth maxWidth="lg">
    <DialogTitle>New evaluation · {filters.month}/{filters.year}</DialogTitle>
    <DialogContent dividers sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {choosing ? <>
        <TextField label="Search eligible employees" value={search} size="small" onChange={event => { setSearch(event.target.value); setPage(0); setEmployee(null); }} />
        <PerformanceQueryState loading={query.isPending} error={query.error} retry={() => void query.refetch()} />
        {!query.isError && query.data && <>
          <TextField select label="Employee" size="small" value={employee?.id ?? ""} onChange={event => setEmployee(query.data.content.find(e => e.id === Number(event.target.value)) ?? null)}>
            <MenuItem value="">Select an employee</MenuItem>{query.data.content.map(e => <MenuItem key={e.id} value={e.id}>{e.employeeCode} — {e.employeeName} ({e.departmentName})</MenuItem>)}
          </TextField>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Button disabled={page === 0 || query.isFetching} onClick={() => { setPage(p => p - 1); setEmployee(null); }}>Previous</Button>
            <Typography variant="body2">Page {page + 1} of {Math.max(1, query.data.totalPages)}</Typography>
            <Button disabled={query.data.last || query.isFetching} onClick={() => { setPage(p => p + 1); setEmployee(null); }}>Next</Button>
          </Box>
        </>}
        <DialogActions sx={{ px: 0 }}><Button onClick={onClose}>Cancel</Button><Button variant="contained" disabled={!employee || query.isFetching || query.isError} onClick={() => setChoosing(false)}>Enter scores</Button></DialogActions>
      </> : <>
        <PerformanceQueryState loading={criteria.isPending} error={criteria.error} retry={() => void criteria.refetch()} />
        {criteria.data && !criteria.isError && employee && <CreateScores key={employee.id} employee={employee} criteria={criteria.data} filters={filters} onCreated={onCreated} onCancel={() => setChoosing(true)} />}
        {criteria.isError && <Button onClick={() => setChoosing(true)}>Back</Button>}
      </>}
    </DialogContent>
  </Dialog>;
}
