import { Box, Paper, Typography } from "@mui/material";
import type { EmployeePerformanceRecord } from "../../types/employeePerformance.types";
import ScoreDisplay from "../common/ScoreDisplay";
export default function CriteriaPerformanceChart({ records }: { records: EmployeePerformanceRecord[] }) {
  const totals = new Map<number, { name: string; marks: number; scored: number }>();
  records.forEach((record) => record.scores.forEach((score) => {
    const prior = totals.get(score.criteriaId) ?? { name: score.name, marks: 0, scored: 0 };
    totals.set(score.criteriaId, { name: prior.name, marks: prior.marks + score.marks, scored: prior.scored + score.scoredMarks });
  }));
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Criteria-wise score comparison</Typography>
    {totals.size ? <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0,1fr))" }, gap: 2 }}>
      {[...totals].map(([id, item]) => <Box key={id} sx={{ display: "grid", gridTemplateColumns: "minmax(120px,1fr) 1fr", alignItems: "center", gap: 2 }}>
        <Typography variant="body2">{item.name}</Typography><ScoreDisplay percentage={item.marks ? item.scored / item.marks * 100 : null} />
      </Box>)}
    </Box> : <Typography color="text.secondary">No criteria scores available.</Typography>}
  </Paper>;
}
