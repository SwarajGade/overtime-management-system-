import { Box, Paper, Typography } from "@mui/material";
import type { EmployeePerformanceSummary } from "../../types/performanceSummary.types";
export default function EmployeePerformanceSummaryCards({ rows }: { rows: EmployeePerformanceSummary[] }) {
  const metrics = [["Records on page", rows.length], ["Draft", rows.filter((r) => r.status === "DRAFT").length],
    ["Pending", rows.filter((r) => r.status.startsWith("PENDING")).length], ["Approved", rows.filter((r) => r.status === "APPROVED").length]];
  return <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" }, gap: 2 }}>
    {metrics.map(([label, value]) => <Paper key={label} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="h5" sx={{ fontWeight: 700 }}>{value}</Typography>
    </Paper>)}
  </Box>;
}
