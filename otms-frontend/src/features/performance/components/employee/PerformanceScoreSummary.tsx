import { Box, Paper, Typography } from "@mui/material";
import type { EmployeePerformanceRecord, SavedScore } from "../../types/employeePerformance.types";
import { scoreTotals } from "../../utils/performanceUtils";
import { formatPercentage, gradeLabel } from "../../utils/performanceGradeUtils";
export default function PerformanceScoreSummary({ record, draft }: { record?: EmployeePerformanceRecord; draft?: SavedScore[] }) {
  const totals = draft ? scoreTotals(draft) : record;
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>{draft ? "Calculated preview" : "Score Summary"}</Typography>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" }, gap: 2 }}>
      {[
        ["Total marks", totals?.totalMarks.toFixed(2) ?? "—"], ["Scored marks", totals?.scoredMarks.toFixed(2) ?? "—"],
        ["Percentage", formatPercentage(totals?.percentage ?? null)], ["Grade", gradeLabel(record?.grade ?? null)],
      ].map(([label, value]) => <Box key={label}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="h5" sx={{ fontWeight: 700 }}>{value}</Typography></Box>)}
    </Box>
    {draft && <Typography variant="caption" color="text.secondary">Final marks and percentage are calculated by the backend when saved.</Typography>}
  </Paper>;
}
