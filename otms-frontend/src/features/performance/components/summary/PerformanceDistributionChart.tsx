import { Box, LinearProgress, Paper, Typography } from "@mui/material";
import type { Distribution } from "../../types/performanceSummary.types";
function DistributionBars({ rows }: { rows: Distribution[] }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (!total) return <Typography color="text.secondary">No evaluations in this period.</Typography>;
  return rows.map(row => <Box key={row.label} sx={{ mb: 1.5 }}>
    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}><Typography variant="body2">{row.label.replace(/_/g, " ")}</Typography><Typography variant="body2">{row.count}</Typography></Box>
    <LinearProgress variant="determinate" value={row.count / total * 100} sx={{ height: 7, borderRadius: 4 }} />
  </Box>);
}
export default function PerformanceDistributionChart({ status, grades }: { status: Distribution[]; grades: Distribution[] }) {
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Evaluation status distribution</Typography>
    <DistributionBars rows={status} />
    <Typography variant="subtitle1" sx={{ fontWeight: 600, mt: 2, mb: 1 }}>Grade distribution</Typography>
    <DistributionBars rows={grades} />
  </Paper>;
}
