
import { Box, Stack, Typography } from "@mui/material";

import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";

import { Outlet } from "react-router-dom";

import sanghiHouse from "../assets/sanghi-house.webp";


const features = [
  "Centralized business applications",
  "Streamlined approval workflows",
  "Secure role-based access",
  "Internal network workspace",
];

export default function AuthLayout() {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        backgroundColor: "#FFFFFF",
      }}
    >
      {/* Left Company Branding Section */}
      <Box
        sx={{
          width: "48%",
          position: "relative",
          overflow: "hidden",
          display: {
            xs: "none",
            md: "flex",
          },
          flexDirection: "column",
          justifyContent: "space-between",
          boxSizing: "border-box",
          color: "#FFFFFF",
          p: { md: 4, lg: 6 },

          backgroundImage: `
            linear-gradient(
              180deg,
              rgba(15, 23, 42, 0.92) 0%,
              rgba(15, 23, 42, 0.30) 35%,
              rgba(15, 23, 42, 0.45) 50%,
              rgba(15, 23, 42, 0.96) 80%,
              #0F172A 100%
            ),
            url("${sanghiHouse}")
          `,

          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        {/* Company Branding */}
        <Box>
          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: "center" }}
          >
            <BusinessOutlinedIcon
              sx={{
                fontSize: 44,
                color: "#D4B77A",
              }}
            />

            <Typography
              variant="h3"
              sx={{
                fontWeight: 700,
                letterSpacing: 4,
                color: "#D4B77A",
              }}
            >
              SANGHI
            </Typography>
          </Stack>

          <Typography
            variant="overline"
            sx={{
              letterSpacing: 3,
              color: "#E2E8F0",
            }}
          >
            Enterprise Workspace
          </Typography>
        </Box>

        {/* Bottom Branding Content */}
        <Box sx={{ mt: 16 }}>
          <Box
            sx={{
              width: 56,
              height: 4,
              backgroundColor: "#D4B77A",
              borderRadius: 2,
              mb: 3,
            }}
          />

          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              lineHeight: 1.3,
            }}
          >
            One workspace.
            <br />
            Connected operations.
          </Typography>

          <Typography
            sx={{
              color: "#CBD5E1",
              mt: 2,
              maxWidth: 440,
              lineHeight: 1.8,
            }}
          >
            Access your business applications through
            a unified enterprise platform.
          </Typography>

          {/* Application Features */}
          <Stack spacing={2} sx={{ mt: 4 }}>
            {features.map((feature) => (
              <Stack
                key={feature}
                direction="row"
                spacing={1.5}
                sx={{ alignItems: "center" }}
              >
                <CheckCircleOutlinedIcon
                  sx={{
                    color: "#D4B77A",
                    fontSize: 21,
                  }}
                />

                <Typography
                  variant="body2"
                  sx={{ color: "#E2E8F0" }}
                >
                  {feature}
                </Typography>
              </Stack>
            ))}
          </Stack>

          {/* Company Footer */}
          <Typography
            variant="caption"
            sx={{
              display: "block",
              color: "#94A3B8",
              mt: 5,
            }}
          >
            © {new Date().getFullYear()} Sanghi
            · Internal Operations Portal
          </Typography>
        </Box>
      </Box>

      {/* Right Authentication Section */}
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FFFFFF",
          p: { xs: 3, sm: 5, lg: 8 },
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}
