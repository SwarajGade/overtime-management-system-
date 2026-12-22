import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";

export default function VerificationDetailPage({ title }: { title: string }) {
  return <Box sx={{ maxWidth: 960, mx: "auto" }}>
    <Stack spacing={3}>
      <Button component={Link} to="/verifications" sx={{ alignSelf: "flex-start" }}>Back to Verifications Page</Button>
      <Typography variant="h4" sx={{ fontWeight: 700 }}>{title}</Typography>
      <Alert severity="info">This verification module is under development</Alert>
    </Stack>
  </Box>;
}
