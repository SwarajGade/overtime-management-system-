import {
  Box,
  Button,
  Typography,
} from "@mui/material";

import GppBadOutlinedIcon from
  "@mui/icons-material/GppBadOutlined";

import { Link } from "react-router-dom";

export default function ForbiddenPage() {
  return (
    <Box
      sx={{
        textAlign: "center",
        py: 10,
      }}
    >
      <GppBadOutlinedIcon
        color="error"
        sx={{ fontSize: 80 }}
      />

    <Typography
    variant="h2"
    sx={{ fontWeight: 700 }}>
    403
    </Typography>

      <Typography variant="h5" sx={{ mt: 2 }}>
        Access denied
      </Typography>

      <Typography
        color="text.secondary"
        sx={{ my: 2 }}
      >
        You do not have permission to
        access this page.
      </Typography>

      <Button
        component={Link}
        to="/dashboard"
        variant="contained"
      >
        Back to Dashboard
      </Button>
    </Box>
  );
}