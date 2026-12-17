import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";

export default function PerformanceDetailPage({ title }: { title: string }) {
  return <Box sx={{ maxWidth: 960, mx: "auto" }}>
    <Stack spacing={3}>
      <Button component={Link} to="/performance" sx={{ alignSelf: "flex-start" }}>Back to Performance Reports</Button>
      <Typography variant="h4" sx={{ fontWeight: 700 }}>{title}</Typography>
      <Alert severity="info">This report is under development. Its measures and calculations have not been defined yet.</Alert>
    </Stack>
  </Box>;
}
