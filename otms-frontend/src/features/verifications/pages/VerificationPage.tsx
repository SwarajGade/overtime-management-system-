import {
  Box,
  Button,
  Typography
} from "@mui/material";

import { Link } from "react-router-dom";

import ArrowBackOutlinedIcon from
  "@mui/icons-material/ArrowBackOutlined";

import VerificationCard from "../components/VerificationCard";

import { verificationOptions } from "../config/verificationConfig";
import { useAccess } from "../../auth/hooks/useAccess";

export default function VerificationPage() {
  const access = useAccess();
  const permissions = access.data?.permissions ?? [];
  const visibleOptions = verificationOptions.filter(({ permission }) =>
    permissions.includes(permission) ||
    permissions.includes(permission.replace(/_VIEW$/, "_UPDATE"))
  );
  return (
    <Box>

      <Button
        component={Link}
        to="/"
        startIcon={<ArrowBackOutlinedIcon />}
        sx={{ mb: 3 }}
      >
        Back to Applications
      </Button>

      <Typography
        variant="h4"
        gutterBottom
        sx={{ fontWeight: 700 }}
      >
        verifications
      </Typography>

      <Typography
        color="text.secondary"
        sx={{ mb: 3 }}
      >
        Choose a verification to open.
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)"
          },
          gap: 2
        }}
      >
        {visibleOptions.map((option) => (
          <VerificationCard
            key={option.id}
            name={option.name}
            description={option.description}
            icon={option.icon}
            path={option.path}
          />
        ))}
      </Box>

    </Box>
  );
}
