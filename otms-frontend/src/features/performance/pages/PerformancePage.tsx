import {
  Box,
  Button,
  Typography
} from "@mui/material";

import { Link } from "react-router-dom";

import ArrowBackOutlinedIcon from
  "@mui/icons-material/ArrowBackOutlined";

import PerformanceCard from "../components/PerformanceCard";

import { performanceOptions } from "../config/performanceConfig";

export default function PerformancePage() {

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
        OsTicket
      </Typography>

      <Typography
        color="text.secondary"
        sx={{ mb: 3 }}
      >
        Choose how you want to access the
        ticketing system.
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
        {performanceOptions.map((option) => (
          <PerformanceCard
            key={option.id}
            name={option.name}
            description={option.description}
            icon={option.icon}
            url={option.url}
          />
        ))}
      </Box>

    </Box>
  );
}