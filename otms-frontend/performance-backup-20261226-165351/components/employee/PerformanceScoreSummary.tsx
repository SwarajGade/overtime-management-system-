import { Box, Paper, Typography } from "@mui/material";
import type { EmployeePerformanceRecord } from "../../types/employeePerformance.types";
import { scoreTotals } from "../../utils/performanceUtils";
import { formatPercentage, gradeLabel } from "../../utils/performanceGradeUtils";
export default function PerformanceScoreSummary({ record }: { record: EmployeePerformanceRecord }) {
  const { totalMarks, scoredMarks, percentage } = scoreTotals(record.scores);
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Score Summary</Typography>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" }, gap: 2 }}>
      {[["Total marks", totalMarks.toFixed(2)], ["Scored marks", scoredMarks.toFixed(2)], ["Percentage", totalMarks ? formatPercentage(percentage) : "—"], ["Grade", gradeLabel(record.grade)]].map(([label, value]) =>
        <Box key={label}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="h5" sx={{ fontWeight: 700 }}>{value}</Typography></Box>)}
    </Box>
    <Typography variant="caption" color="text.secondary">Preview percentage uses scored marks divided by total marks. Grading thresholds are not configured.</Typography>
  </Paper>;
}
