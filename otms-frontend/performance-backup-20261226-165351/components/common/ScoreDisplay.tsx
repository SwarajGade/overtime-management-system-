import { Box, LinearProgress, Typography } from "@mui/material";
import { formatPercentage } from "../../utils/performanceGradeUtils";
export default function ScoreDisplay({ percentage }: { percentage: number | null }) {
  return <Box sx={{ minWidth: 100 }}>
    <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatPercentage(percentage)}</Typography>
    <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, percentage ?? 0))} sx={{ height: 5, borderRadius: 3 }} />
  </Box>;
}
