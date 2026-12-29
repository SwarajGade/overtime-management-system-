import { Box, Paper, Typography } from "@mui/material";
import type { CriteriaAggregate } from "../../types/performanceSummary.types";
import ScoreDisplay from "../common/ScoreDisplay";
export default function CriteriaPerformanceChart({ rows }: { rows: CriteriaAggregate[] }) {
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Criteria-wise score comparison</Typography>
    {rows.length ? <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0,1fr))" }, gap: 2 }}>
      {rows.map(item => <Box key={item.criteriaId} sx={{ display: "grid", gridTemplateColumns: "minmax(120px,1fr) 1fr", alignItems: "center", gap: 2 }}>
        <Box><Typography variant="body2">{item.name}</Typography><Typography variant="caption" color="text.secondary">{item.scoreCount} scores</Typography></Box><ScoreDisplay percentage={item.percentage} />
      </Box>)}
    </Box> : <Typography color="text.secondary">No criteria scores available.</Typography>}
  </Paper>;
}
