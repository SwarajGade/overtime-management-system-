import { Box, Paper, Typography } from "@mui/material";
import type { DepartmentPerformanceSummary } from "../../types/performanceSummary.types";
import ScoreDisplay from "../common/ScoreDisplay";
export default function DepartmentScoreChart({ rows }: { rows: DepartmentPerformanceSummary[] }) {
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Department score comparison</Typography>
    {rows.length ? rows.map((row) => <Box key={row.id} sx={{ display: "grid", gridTemplateColumns: "minmax(120px, 1fr) 2fr", gap: 2, alignItems: "center", mb: 2 }}>
      <Typography variant="body2">{row.departmentName}</Typography><ScoreDisplay percentage={row.evaluatedEmployees ? row.averagePercentage : null} />
    </Box>) : <Typography color="text.secondary">No departments available.</Typography>}
  </Paper>;
}
