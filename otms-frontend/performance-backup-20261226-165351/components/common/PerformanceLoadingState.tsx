import { Box, CircularProgress, Typography } from "@mui/material";
export default function PerformanceLoadingState({ label = "Loading performance data…" }: { label?: string }) {
  return <Box role="status" sx={{ minHeight: 180, display: "grid", placeContent: "center", justifyItems: "center", gap: 2 }}>
    <CircularProgress size={28} /><Typography color="text.secondary" variant="body2">{label}</Typography>
  </Box>;
}
