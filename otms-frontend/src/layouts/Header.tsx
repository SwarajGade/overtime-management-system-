
import { useState, type ReactNode } from "react";

import {
  AppBar,
  Avatar,
  Box,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";

import InsertChartOutlinedIcon from "@mui/icons-material/InsertChartOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";

import { useLocation, useNavigate } from "react-router-dom";

import { ROLE_LABELS } from "../config/constants";
import CompanyBrand from "../features/applications/components/CompanyBrand";
import { useAuth } from "../features/auth/hooks/useAuth";


interface HeaderProps {
  onMenuClick?: () => void;
  title?: string;
  showCompanyBrand?: boolean;
  productivityMode?: boolean;
  dashboardHeader?: boolean;
  dashboardSubtitle?: string;
  children?: ReactNode;
}

export default function Header({
  onMenuClick,
  title = "Overtime Management System",
  showCompanyBrand = false,
  productivityMode = false,
  dashboardHeader = false,
  dashboardSubtitle,
  children,
}: HeaderProps) {
  const navigate = useNavigate();

  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const isApplicationsPage = pathname === "/";
  const [anchorEl, setAnchorEl] =
    useState<HTMLElement | null>(null);

  const initials = user?.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join("")
    .toUpperCase();

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        position: "sticky",
        overflow: dashboardHeader ? "hidden" : undefined,
        isolation: dashboardHeader ? "isolate" : undefined,
        backgroundColor: dashboardHeader
          ? "#061638"
          : showCompanyBrand
            ? "#0F172A"
            : "#FFFFFF",

        color: dashboardHeader || showCompanyBrand
          ? "#FFFFFF"
          : productivityMode ? "#071B55" : "#0F172A",

        borderBottom: dashboardHeader ? "none" : "1px solid",
        backgroundImage: dashboardHeader
          ? "radial-gradient(ellipse at 16% 50%, rgba(8, 123, 255, 0.2) 0%, rgba(8, 123, 255, 0) 34%), linear-gradient(105deg, #03102F 0%, #061638 48%, #09245B 100%)"
          : "none",
        borderColor: dashboardHeader ? "rgba(40, 120, 184, 0.72)" : showCompanyBrand ? "#334155" : "#E2E8F0",
        ...(dashboardHeader
          ? {
            "&::before": {
              content: '""',
              position: "absolute",
              inset: 0,
              zIndex: 0,
              pointerEvents: "none",
              backgroundImage: [
                "radial-gradient(ellipse 48% 250% at -4% 150%, transparent 65%, rgba(0, 174, 255, 0.82) 65.5%, rgba(0, 174, 255, 0.12) 66.2%, transparent 67%)",
                "radial-gradient(ellipse 20% 235% at 63% 158%, transparent 68%, rgba(255, 204, 76, 0.92) 68.5%, rgba(255, 204, 76, 0.22) 69.2%, transparent 70%)",
                "radial-gradient(ellipse at 10% 44%, rgba(0, 117, 255, 0.1), transparent 34%)",
              ].join(", "),
            },
            "&::after": {
              content: '""',
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 2,
              zIndex: 2,
              pointerEvents: "none",
              background: "linear-gradient(90deg, #F5C84C 0%, #FFD45C 38%, #E7B940 68%, #087BFF 100%)",
              boxShadow: "0 0 8px rgba(245, 200, 76, 0.48), 0 0 12px rgba(8, 123, 255, 0.24)",
            },
          }
          : {}),
      }}
    >
      <Toolbar
        sx={{
          gap: { xs: 1, sm: 2 },
          // flexWrap: dashboardHeader ? "wrap" : "nowrap",
          flexWrap: dashboardHeader ? { xs: "wrap", lg: "nowrap" } : "nowrap",
          px: dashboardHeader ? { xs: 1.5, sm: 2, lg: 2.5 } : undefined,
          py: dashboardHeader ? { xs: 1, sm: 1.1, lg: 0 } : undefined,
          minHeight: {
            xs: dashboardHeader ? 72 : 64,
            sm: dashboardHeader ? 82 : showCompanyBrand ? 80 : 64,
            lg: dashboardHeader ? 82 : undefined,
          },
          position: dashboardHeader ? "relative" : undefined,
          zIndex: dashboardHeader ? 1 : undefined,
          alignItems: "center",
        }}
      >
        {/* Mobile Navigation */}
        {onMenuClick && (
          <IconButton
            aria-label="Open navigation"
            onClick={onMenuClick}
            sx={{
              color: "inherit",
              display: "inline-flex",
            }}
          >
            <MenuIcon />
          </IconButton>
        )}

        {/* Company Branding or Application Title */}
        <Box sx={{ flexGrow: dashboardHeader ? 0 : 1, minWidth: dashboardHeader ? { xs: 0, sm: 240 } : 0, order: 0 }}>
          {showCompanyBrand ? (
            <>
              <Box
                sx={
                  isApplicationsPage
                    ? { display: { xs: "block", md: "none" } }
                    : undefined
                }
              >
                <CompanyBrand size="small" darkBackground />
              </Box>

              {isApplicationsPage && (
                <Typography
                  variant="h6"
                  sx={{ display: { xs: "none", md: "block" }, fontWeight: 600 }}
                >
                  Applications
                </Typography>
              )}
            </>
          ) : (
            dashboardHeader ? (
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", minWidth: 0 }}>
                <InsertChartOutlinedIcon sx={{ color: "#FFFFFF", fontSize: { xs: 30, sm: 38 }, flexShrink: 0, filter: "drop-shadow(0 0 5px rgba(255,255,255,0.15))" }} />
                <Box sx={{ width: 2, height: { xs: 30, sm: 38 }, flexShrink: 0, bgcolor: "#F5C84C", boxShadow: "0 0 7px rgba(245,200,76,0.42)" }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    component="h1"
                    sx={{ color: "#FFFFFF", fontWeight: 750, lineHeight: 1.12, fontSize: { xs: "1.1rem", sm: "1.3rem", lg: "1.6rem" }, whiteSpace: { lg: "nowrap" } }}
                  >
                    {title}
                  </Typography>
                  {dashboardSubtitle && (
                    <Stack direction="row" spacing={0.75} sx={{ mt: 0.35, alignItems: "center" }}>
                      <Box sx={{ width: { xs: 15, sm: 28 }, height: 2, bgcolor: "#DCA82E", boxShadow: "0 0 5px rgba(220,168,46,0.25)" }} />
                      <Typography sx={{ color: "#FFD34E", fontSize: { xs: "0.72rem", sm: "0.8rem" }, lineHeight: 1.1 }}>
                        {dashboardSubtitle}
                      </Typography>
                      <Box sx={{ width: { xs: 15, sm: 28 }, height: 2, bgcolor: "#DCA82E", boxShadow: "0 0 5px rgba(220,168,46,0.25)" }} />
                    </Stack>
                  )}
                </Box>
              </Stack>
            ) : (
              <Typography
                variant="h6"
                sx={{ fontWeight: 600, fontSize: { xs: "1rem", sm: "1.2rem" } }}
              >
                {title}
              </Typography>
            )
          )}
        </Box>

        {dashboardHeader && children && (
          <Box
            sx={{
              order: { xs: 3, lg: 1 },
              flex: { xs: "1 0 100%", lg: "1 1 auto" },
              display: "flex",
              alignItems: "center",
              justifyContent: { xs: "stretch", lg: "flex-end" }, minWidth: 0,
            }}
          >
            {children}
          </Box>
        )}

        {dashboardHeader ? (
          <IconButton
            aria-label={`Account menu${user ? ` for ${user.fullName}` : ""}`}
            aria-haspopup="menu"
            aria-expanded={Boolean(anchorEl)}
            onClick={(event) => setAnchorEl(event.currentTarget)}
            sx={{
              order: { xs: 2, lg: 2 },
              gap: { xs: 0.5, sm: 0.9 },
              px: 0.5,
              color: "#FFFFFF",
              borderRadius: 2,
              "&:hover": { backgroundColor: "rgba(255,255,255,0.06)" },
              "&.Mui-focusVisible": { outline: "2px solid #F5C84C", outlineOffset: 2 },
            }}
          >
            <Typography
              sx={{
                display: { xs: "none", sm: "block" },
                color: "#FFFFFF",
                fontSize: "0.9rem",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              {user ? ROLE_LABELS[user.role] ?? user.fullName : ""}
            </Typography>
            <Avatar
              sx={{
                width: 46,
                height: 46,
                color: "#FFFFFF",
                bgcolor: "#0B2754",
                border: "1.5px solid rgba(216, 237, 255, 0.9)",
                boxShadow: "0 0 10px rgba(8, 123, 255, 0.22)",
              }}
            >
              <PersonOutlineIcon sx={{ fontSize: 30 }} />
            </Avatar>
            <KeyboardArrowDownIcon sx={{ fontSize: 20, color: "#D0DDF0" }} />
          </IconButton>
        ) : (
          <>
            <Box
              sx={{
                textAlign: "right",
                display: { xs: "none", sm: "block" },
              }}
            >
              <Typography sx={{ fontWeight: 600, fontSize: "0.9rem", color: showCompanyBrand ? "#FFFFFF" : "#0F172A" }}>
                {user?.fullName}
              </Typography>
              <Typography variant="caption" sx={{ color: showCompanyBrand ? "#CBD5E1" : "text.secondary" }}>
                {user ? ROLE_LABELS[user.role] ?? user.role : ""}
              </Typography>
            </Box>

            <IconButton
              aria-label="Account menu"
              aria-haspopup="menu"
              aria-expanded={Boolean(anchorEl)}
              onClick={(event) => setAnchorEl(event.currentTarget)}
              sx={{
                gap: 0.5,
                color: showCompanyBrand ? "#CBD5E1" : "#64748B",
              }}
            >
              <Avatar
                sx={{
                  width: 40,
                  height: 40,
                  fontSize: "0.9rem",
                  fontWeight: 600,
                  bgcolor: showCompanyBrand ? "#334155" : "#DBEAFE",
                  color: showCompanyBrand ? "#D4B77A" : "#1D4ED8",
                }}
              >
                {initials}
              </Avatar>
              <KeyboardArrowDownIcon sx={{ fontSize: 20, display: { xs: "none", sm: "block" } }} />
            </IconButton>
          </>
        )}

        {/* Account Dropdown Menu */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "right",
          }}
          transformOrigin={{
            vertical: "top",
            horizontal: "right",
          }}
          slotProps={{
            paper: {
              sx: {
                mt: 1,
                minWidth: 220,
                borderRadius: 2,
                border: "1px solid #E2E8F0",
                boxShadow:
                  "0 8px 24px rgba(15, 23, 42, 0.12)",
              },
            },
          }}
        >
          {/* Account Details */}
          <Box sx={{ px: 2, py: 1.5 }}>
            <Typography
              sx={{ fontWeight: 600 }}
            >
              {user?.fullName}
            </Typography>

            <Typography
              variant="caption"
              color="text.secondary"
            >
              {user ? ROLE_LABELS[user.role] ?? user.role : ""}
            </Typography>
          </Box>

          <Divider />

          {/* Profile */}
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              navigate("/profile");
            }}
          >
            <ListItemIcon>
              <PersonOutlineIcon fontSize="small" />
            </ListItemIcon>

            My Profile
          </MenuItem>

          <Divider />

          {/* Logout */}
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              logout();
            }}
            sx={{ color: "error.main" }}
          >
            <ListItemIcon>
              <LogoutIcon
                fontSize="small"
                color="error"
              />
            </ListItemIcon>

            Logout
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
