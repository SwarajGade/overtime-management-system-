import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import type { PerformanceScore } from "../../types/employeePerformance.types";
export default function PerformanceCriteriaTable({ scores, editable, onChange }: {
  scores: PerformanceScore[]; editable: boolean; onChange: (scores: PerformanceScore[]) => void;
}) {
  const setScore = (id: number, patch: Partial<PerformanceScore>) => onChange(scores.map((score) => score.criteriaId === id ? { ...score, ...patch } : score));
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1.5 }}>Evaluation Criteria</Typography>
    <TableContainer><Table size="small" sx={{ minWidth: 820 }}>
      <TableHead><TableRow>{["Criterion", "Norm", "Achieved", "Maximum marks", "Scored marks", "Remarks"].map((head) => <TableCell key={head} sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>{head}</TableCell>)}</TableRow></TableHead>
      <TableBody>{scores.map((score) => <TableRow key={score.criteriaId}>
        <TableCell sx={{ whiteSpace: "nowrap" }}>{score.name}</TableCell>
        <TableCell>{score.normValue == null ? "—" : `${score.normValue} ${score.unit ?? ""}`}</TableCell>
        <TableCell>{editable ? <TextField size="small" type="number" value={score.achievedValue ?? ""} onChange={(event) => setScore(score.criteriaId, { achievedValue: event.target.value === "" ? null : Number(event.target.value) })} sx={{ width: 105 }} /> : score.achievedValue ?? "—"}</TableCell>
        <TableCell>{score.marks}</TableCell>
        <TableCell>{editable ? <TextField size="small" type="number" value={Number.isFinite(score.scoredMarks) ? score.scoredMarks : ""} error={!Number.isFinite(score.scoredMarks) || score.scoredMarks < 0 || score.scoredMarks > score.marks}
          onChange={(event) => setScore(score.criteriaId, { scoredMarks: event.target.value === "" ? NaN : Number(event.target.value) })} sx={{ width: 105 }} /> : score.scoredMarks.toFixed(2)}</TableCell>
        <TableCell>{editable ? <TextField size="small" value={score.remarks ?? ""} onChange={(event) => setScore(score.criteriaId, { remarks: event.target.value })} fullWidth /> : score.remarks || "—"}</TableCell>
      </TableRow>)}</TableBody>
    </Table></TableContainer>
  </Paper>;
}
