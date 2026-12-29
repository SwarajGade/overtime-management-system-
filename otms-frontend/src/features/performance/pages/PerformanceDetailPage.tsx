import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { useAccess } from "../../auth/hooks/useAccess";

export default function PerformanceDetailPage({ title }: { title: string }) {
  const access = useAccess();
  const production = access.data?.permissions.includes("PERFORMANCE_PRODUCTION_VIEW") ?? false;
  return <Box sx={{ maxWidth: 960, mx: "auto" }}>
    <Stack spacing={3}>
      <Button component={Link} to="/performance" sx={{ alignSelf: "flex-start" }}>Back to Performance Reports</Button>
      <Typography variant="h4" sx={{ fontWeight: 700 }}>{title}</Typography>
      {title === "Costing" && production
        ? <Button component={Link} to="/performance/production" variant="contained">Open production costing reports</Button>
        : <Alert severity="info">Production report access and configured inputs are required.</Alert>}
    </Stack>
  </Box>;
}
