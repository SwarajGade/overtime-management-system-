import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import { Alert, Box, Button, Paper, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";

interface PerformanceDetailPageProps {
  title: string;
}

export default function PerformanceDetailPage({
  title,
}: PerformanceDetailPageProps) {
  return (
    <Stack spacing={2} sx={{ width: "100%", maxWidth: 1200, mx: "auto" }}>
      <Box>
        <Button
          component={Link}
          to="/performance"
          size="small"
          startIcon={<ArrowBackOutlinedIcon />}
          sx={{ mb: 0.75, px: 0 }}
        >
          Performance Reports
        </Button>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
      </Box>

      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 2 }}>
        <Alert severity="info" sx={{ py: 0.5 }}>
          This report is under development. Its measures and calculations have not
          been defined yet.
        </Alert>
      </Paper>
    </Stack>
  );
}
