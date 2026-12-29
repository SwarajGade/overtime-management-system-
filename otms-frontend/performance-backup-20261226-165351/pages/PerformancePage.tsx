import {
  Box,
  Button,
  Typography,
} from "@mui/material";

import { Link } from "react-router-dom";

import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";

import PerformanceCard from "../components/PerformanceCard";

import { performanceOptions } from "../config/performanceConfig";
import { useAccess } from "../../auth/hooks/useAccess";

export default function PerformancePage() {
  const access = useAccess();

  const permissions = access.data?.permissions ?? [];

  const visibleOptions = performanceOptions.filter((option) =>
    permissions.includes(option.permission),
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
        Performance Reports
      </Typography>

      <Typography
        color="text.secondary"
        sx={{ mb: 3 }}
      >
        Choose a report to open.
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            md: "repeat(3, 1fr)",
          },
          gap: 2,
        }}
      >
        {visibleOptions.map((option) => (
          <PerformanceCard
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
