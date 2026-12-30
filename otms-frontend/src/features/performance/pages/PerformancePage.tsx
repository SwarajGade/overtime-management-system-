import {
  Box,
  Button,
  Stack,
  Typography,
} from "@mui/material";

import { Link } from "react-router-dom";

import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";

import PerformanceCard from "../components/PerformanceCard";

import { useAccess } from "../../auth/hooks/useAccess";
import { performanceOptions } from "../config/performanceConfig";

export default function PerformancePage() {
  const access = useAccess();

  const visibleOptions = performanceOptions.filter(
    (option) =>
      !option.permission ||
      access.data?.permissions.includes(option.permission)
  );

  return (
    <Box sx={{ width: "100%" }}>

      {/* Page Navigation */}
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
          mb: 2,
        }}
      >
        <Button
          component={Link}
          to="/"
          size="small"
          startIcon={<ArrowBackOutlinedIcon />}
          sx={{
            textTransform: "none",
            fontWeight: 600,
            px: 0,
          }}
        >
          Back to Applications
        </Button>

        <Typography
          variant="body2"
          color="text.secondary"
        >
          {visibleOptions.length} available reports
        </Typography>
      </Stack>

      {/* Performance Applications */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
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