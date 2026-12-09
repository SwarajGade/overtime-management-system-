import { Box, Stack, Typography } from "@mui/material";

import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";

import { Outlet } from "react-router-dom";

const features = [
  "Centralized workforce management",
  "Two-level approval workflow",
  "Secure role-based access",
  "Internal network application",
];

export default function AuthLayout() {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
      }}
    >
      {/* Left Branding Section */}
      <Box
        sx={{
          width: "42%",
          display: {
            xs: "none",
            md: "flex",
          },
          flexDirection: "column",
          justifyContent: "center",
          backgroundColor: "#0F172A",
          color: "#FFFFFF",
          p: 6,
        }}
      >
        <AccessTimeIcon
          sx={{
            fontSize: 56,
            color: "#93C5FD",
            mb: 3,
          }}
        />

        <Typography
          variant="h3"
          sx={{ fontWeight: 700 }}
        >
          OTMS
        </Typography>

        <Typography
          variant="h5"
          sx={{ mt: 2 }}
        >
          Overtime Management System
        </Typography>

        <Typography
          sx={{
            color: "#CBD5E1",
            mt: 2,
          }}
        >
          Simplify overtime registration,
          approvals and workforce reporting.
        </Typography>

        {/* Application Features */}
        <Stack spacing={2} sx={{ mt: 5 }}>
          {features.map((feature) => (
            <Stack
              key={feature}
              direction="row"
              spacing={2}
              sx={{
                alignItems: "center",
              }}
            >
              <CheckCircleOutlinedIcon
                sx={{ color: "#93C5FD" }}
              />

              <Typography variant="body2">
                {feature}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Box>

      {/* Right Authentication Section */}
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FFFFFF",
          p: 3,
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}