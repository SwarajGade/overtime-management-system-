import { Box, LinearProgress, Paper, Typography } from "@mui/material";
import type { EmployeePerformanceSummary } from "../../types/performanceSummary.types";
export default function PerformanceDistributionChart({ rows }: { rows: EmployeePerformanceSummary[] }) {
  const counts = new Map<string, number>();
  const grades = new Map<string, number>();
  rows.forEach((row) => { const grade = row.grade ?? "Ungraded"; grades.set(grade, (grades.get(grade) ?? 0) + 1); const status = row.status.replace(/_/g, " "); counts.set(status, (counts.get(status) ?? 0) + 1); });
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Evaluation status distribution</Typography>
    {counts.size ? [...counts].map(([label, count]) => <Box key={label} sx={{ mb: 1.5 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}><Typography variant="body2">{label}</Typography><Typography variant="body2">{count}</Typography></Box>
      <LinearProgress variant="determinate" value={count / rows.length * 100} sx={{ height: 7, borderRadius: 4 }} />
    </Box>) : <Typography color="text.secondary">No evaluations in this period.</Typography>}
    <Typography variant="subtitle1" sx={{ fontWeight: 600, mt: 2, mb: 1 }}>Grade distribution</Typography>
    {grades.size ? [...grades].map(([label, count]) => <Box key={label} sx={{ mb: 1 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}><Typography variant="body2">{label}</Typography><Typography variant="body2">{count}</Typography></Box>
      <LinearProgress variant="determinate" value={count / rows.length * 100} color="secondary" sx={{ height: 7, borderRadius: 4 }} />
    </Box>) : <Typography color="text.secondary">No grade data available.</Typography>}
    <Typography variant="caption" color="text.secondary">Grade thresholds have not been configured.</Typography>
  </Paper>;
}
