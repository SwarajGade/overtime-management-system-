import { useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Typography } from "@mui/material";
import type { PendingEvaluation } from "../../types/employeePerformance.types";
import type { PerformanceSummaryFilters } from "../../types/performanceSummary.types";
import { useEmployeePerformanceRecord, usePendingEvaluations } from "../../hooks/useEmployeePerformance";
import { usePerformanceAccess } from "../../hooks/usePerformanceAccess";
import { usePerformanceMutations } from "../../hooks/usePerformanceMutations";
import { performanceError } from "../../utils/performanceUtils";
import PerformanceQueryState from "../common/PerformanceQueryState";
import EmployeeInformationCard from "./EmployeeInformationCard";
import PerformanceCriteriaTable from "./PerformanceCriteriaTable";
import PerformanceScoreSummary from "./PerformanceScoreSummary";
import PerformanceApprovalSection from "./PerformanceApprovalSection";
function ReviewDialog({ row, close }: { row: PendingEvaluation; close: () => void }) {
  const query = useEmployeePerformanceRecord(row.id);
  const access = usePerformanceAccess();
  const { decision } = usePerformanceMutations();
  const [remarks, setRemarks] = useState("");
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const valid = !!query.data && query.data.status === "PENDING_APPROVAL" && !query.isFetching && !query.isError && remarks.length <= 1000;
  const execute = () => {
    if (!action || !valid || (action === "reject" && !remarks.trim())) return;
    decision.mutate({ id: row.id, action, data: { expectedRevision: row.revision, remarks } }, { onSuccess: close });
  };
  return <Dialog open maxWidth="lg" fullWidth onClose={() => { if (!decision.isPending) close(); }}>
    <DialogTitle>Review evaluation · {row.employeeName}</DialogTitle>
    <DialogContent dividers sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <PerformanceQueryState loading={query.isPending} error={query.error} retry={() => void query.refetch()} />
      {query.data && !query.isError && <>
        <EmployeeInformationCard record={query.data} />
        <PerformanceCriteriaTable scores={query.data.scores} editable={false} onChange={() => {}} />
        <PerformanceScoreSummary record={query.data} />
        <Typography>{query.data.remarks || "No evaluation remarks."}</Typography>
        <PerformanceApprovalSection approvals={query.data.approvals} />
        <TextField label="Reviewer remarks (required for rejection)" multiline minRows={2} value={remarks} disabled={decision.isPending} onChange={e => setRemarks(e.target.value)} />
        {query.data.status !== "PENDING_APPROVAL" && <Alert severity="warning">This evaluation is no longer pending. Close and refresh the queue.</Alert>}
      </>}
      {decision.isError && <Alert severity="error">{performanceError(decision.error)}</Alert>}
      {action && <Alert severity={action === "approve" ? "info" : "warning"}>Confirm {action === "approve" ? "approval" : "rejection"} of this evaluation.</Alert>}
    </DialogContent>
    <DialogActions>
      <Button disabled={decision.isPending} onClick={close}>Close</Button>
      {action ? <><Button disabled={decision.isPending} onClick={() => setAction(null)}>Back</Button><Button variant="contained" color={action === "reject" ? "error" : "primary"} disabled={!valid || decision.isPending || (action === "reject" && !remarks.trim())} onClick={execute}>Confirm {action}</Button></> : <>
        {access.reject && <Button disabled={!valid || !remarks.trim()} color="error" variant="outlined" onClick={() => setAction("reject")}>Reject</Button>}
        {access.approve && <Button disabled={!valid} variant="contained" onClick={() => setAction("approve")}>Approve</Button>}
      </>}
    </DialogActions>
  </Dialog>;
}
export default function PerformanceReviewQueue({ filters }: { filters: PerformanceSummaryFilters }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(25);
  const [selected, setSelected] = useState<PendingEvaluation | null>(null);
  const query = usePendingEvaluations(filters, search, page, size);
  const data = query.isError ? undefined : query.data;
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
    <TextField size="small" label="Search pending evaluations" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
    <PerformanceQueryState loading={query.isPending} error={query.error} retry={() => void query.refetch()} />
    {data && <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="h6">Pending approval ({data.totalElements})</Typography>
      <TableContainer><Table size="small" sx={{ minWidth: 820 }}><TableHead><TableRow>
        {["Code", "Employee", "Department", "Score", "Submitted by", "Submitted at", "Action"].map(head => <TableCell key={head}>{head}</TableCell>)}
      </TableRow></TableHead><TableBody>{data.content.map(row => <TableRow key={row.id}>
        <TableCell>{row.employeeCode}</TableCell><TableCell>{row.employeeName}</TableCell><TableCell>{row.departmentName}</TableCell><TableCell>{row.percentage.toFixed(2)}%</TableCell>
        <TableCell>{row.createdByName}</TableCell><TableCell>{new Date(row.submittedAt).toLocaleString("en-IN")}</TableCell><TableCell><Button onClick={() => setSelected(row)} disabled={query.isFetching}>Review</Button></TableCell>
      </TableRow>)}{!data.content.length && <TableRow><TableCell colSpan={7}>No eligible pending evaluations.</TableCell></TableRow>}</TableBody></Table></TableContainer>
      <TablePagination component="div" count={data.totalElements} page={page} rowsPerPage={size} rowsPerPageOptions={[10,25,50,100]} onPageChange={(_, next) => setPage(next)} onRowsPerPageChange={e => { setSize(Number(e.target.value)); setPage(0); }} />
    </Paper>}
    {selected && <ReviewDialog key={selected.id} row={selected} close={() => { setSelected(null); setPage(0); void query.refetch(); }} />}
  </Box>;
}
