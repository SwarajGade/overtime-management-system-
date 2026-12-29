import { useState } from "react";
import { Alert, Box, Button } from "@mui/material";
import type { EmployeePerformanceRecord } from "../../types/employeePerformance.types";
import EmployeeInformationCard from "./EmployeeInformationCard";
import PerformanceCriteriaTable from "./PerformanceCriteriaTable";
import PerformanceRemarks from "./PerformanceRemarks";
import PerformanceScoreSummary from "./PerformanceScoreSummary";
import PerformanceApprovalSection from "./PerformanceApprovalSection";
import { usePerformanceMutations } from "../../hooks/usePerformanceMutations";
export default function EmployeePerformanceForm({ record }: { record: EmployeePerformanceRecord }) {
  const [draft, setDraft] = useState(record);
  const [notice, setNotice] = useState("");
  const { saveDraft } = usePerformanceMutations();
  const editable = record.status === "DRAFT";
  const invalid = draft.scores.some((s) => !Number.isFinite(s.scoredMarks) || s.scoredMarks < 0 || s.scoredMarks > s.marks);
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
    <EmployeeInformationCard record={record} />
    <PerformanceCriteriaTable scores={draft.scores} editable={editable} onChange={(scores) => { setDraft((old) => ({ ...old, scores })); setNotice(""); }} />
    <PerformanceScoreSummary record={draft} />
    <PerformanceRemarks value={draft.remarks} editable={editable} onChange={(remarks) => { setDraft((old) => ({ ...old, remarks })); setNotice(""); }} />
    {editable && <Box sx={{ display: "flex", gap: 1, "@media print": { display: "none" } }}>
      <Button variant="contained" disabled={invalid} onClick={() => setNotice(saveDraft(draft) ? "Demo draft saved in memory. Refreshing resets all demo changes." : "Draft could not be saved; check the marks.")}>Save demo draft</Button>
      <Button onClick={() => { setDraft(record); setNotice(""); }}>Reset unsaved changes</Button>
    </Box>}
    {notice && <Alert severity={notice.startsWith("Demo draft") ? "success" : "warning"}>{notice}</Alert>}
    <PerformanceApprovalSection approvals={record.approvals} />
  </Box>;
}
