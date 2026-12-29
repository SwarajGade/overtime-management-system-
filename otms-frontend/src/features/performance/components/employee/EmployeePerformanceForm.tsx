import { useState } from "react";
import { Alert, Box, Button, TextField, Typography } from "@mui/material";
import type { EmployeePerformanceRecord, Evaluation, PerformanceScore } from "../../types/employeePerformance.types";
import { usePerformanceMutations } from "../../hooks/usePerformanceMutations";
import { usePerformanceAccess } from "../../hooks/usePerformanceAccess";
import { performanceError, scoreInputs, validateScores } from "../../utils/performanceUtils";
import EmployeeInformationCard from "./EmployeeInformationCard";
import PerformanceCriteriaTable from "./PerformanceCriteriaTable";
import PerformanceRemarks from "./PerformanceRemarks";
import PerformanceScoreSummary from "./PerformanceScoreSummary";
import PerformanceApprovalSection from "./PerformanceApprovalSection";

function DraftEditor({ record, evaluation, refreshing }: { record: EmployeePerformanceRecord; evaluation: Evaluation; refreshing: boolean }) {
  const access = usePerformanceAccess();
  const { update, submit, decision } = usePerformanceMutations();
  const [scores, setScores] = useState<PerformanceScore[]>(() => evaluation.scores.map(s => {
    const label = record.scores.find(r => r.criteriaId === s.criteriaId);
    return { ...s, name: label?.name ?? `Criterion ${s.criteriaId}`, unit: label?.unit ?? null };
  }));
  const [remarks, setRemarks] = useState(evaluation.remarks ?? "");
  const [reason, setReason] = useState("");
  const editable = evaluation.status === "DRAFT" && access.update;
  const busy = refreshing || update.isPending || submit.isPending || decision.isPending;
  const dirty = remarks !== (evaluation.remarks ?? "") || JSON.stringify(scoreInputs(scores)) !== JSON.stringify(scoreInputs(evaluation.scores));
  const valid = validateScores(scores) && remarks.length <= 4000 && evaluation.revision !== null;
  const error = update.error || submit.error || decision.error;
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
    {evaluation.status === "DRAFT" ? <>
      <PerformanceCriteriaTable scores={scores} editable={editable && !busy} onChange={setScores} />
      <PerformanceScoreSummary record={record} draft={editable ? scores : undefined} />
      <PerformanceRemarks value={remarks} editable={editable && !busy} onChange={setRemarks} />
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, "@media print": { display: "none" } }}>
        {editable && <Button variant="contained" disabled={!valid || !dirty || busy} onClick={() => {
          if (evaluation.revision !== null) update.mutate({ id: evaluation.id, data: { expectedRevision: evaluation.revision, remarks, scores: scoreInputs(scores) } });
        }}>{update.isPending ? "Saving…" : "Save draft"}</Button>}
        {access.submit && <Button color="success" variant="outlined" disabled={!valid || dirty || busy} onClick={() => {
          if (evaluation.revision !== null && window.confirm("Submit saved evaluation for approval? It will become read-only.")) submit.mutate({ id: evaluation.id, revision: evaluation.revision });
        }}>Submit for approval</Button>}
      </Box>
      {dirty && <Typography variant="body2" color="text.secondary">Save your changes before submitting.</Typography>}
    </> : <>
      <PerformanceCriteriaTable scores={record.scores} editable={false} onChange={() => {}} />
      <PerformanceScoreSummary record={record} />
      <PerformanceRemarks value={record.remarks ?? ""} editable={false} onChange={() => {}} />
      {evaluation.status === "REJECTED" && access.reopen && evaluation.revision !== null && <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
        <TextField label="Reason for reopening" size="small" fullWidth value={reason} disabled={busy} onChange={e => setReason(e.target.value)} />
        <Button variant="contained" disabled={busy || !reason.trim() || reason.length > 1000} onClick={() => {
          if (evaluation.revision !== null && window.confirm("Reopen this rejected evaluation as a draft?")) decision.mutate({ id: evaluation.id, action: "reopen", data: { expectedRevision: evaluation.revision, remarks: reason } });
        }}>Reopen</Button>
      </Box>}
    </>}
    {error && <Alert severity="error">{performanceError(error)}</Alert>}
  </Box>;
}

export default function EmployeePerformanceForm({ record, evaluation, refreshing = false }: { record: EmployeePerformanceRecord; evaluation?: Evaluation; refreshing?: boolean }) {
  const access = usePerformanceAccess();
  const ownerCanEdit = evaluation && evaluation.revision !== null && evaluation.status === record.status &&
    ((evaluation.status === "DRAFT" && (access.update || access.submit)) || (evaluation.status === "REJECTED" && access.reopen));
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
    <EmployeeInformationCard record={record} />
    {ownerCanEdit ? <DraftEditor key={`${evaluation.id}:${evaluation.revision}:${evaluation.status}`} record={record} evaluation={evaluation} refreshing={refreshing} /> : <>
      <PerformanceCriteriaTable scores={record.scores} editable={false} onChange={() => {}} />
      <PerformanceScoreSummary record={record} />
      <PerformanceRemarks value={record.remarks ?? ""} editable={false} onChange={() => {}} />
    </>}
    <PerformanceApprovalSection approvals={record.approvals} />
  </Box>;
}
