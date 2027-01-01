
import { useState } from "react";

import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Avatar,
  IconButton,
  Menu,
  MenuItem,
  Divider,
  ListItemIcon,
} from "@mui/material";

import MenuIcon from "@mui/icons-material/Menu";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";

import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../features/auth/hooks/useAuth";
import { ROLE_LABELS } from "../config/constants";
import CompanyBrand from "../features/applications/components/CompanyBrand";


interface HeaderProps {
  onMenuClick?: () => void;
  title?: string;
  showCompanyBrand?: boolean;
  productivityMode?: boolean;
}

export default function Header({
  onMenuClick,
  title = "Overtime Management System",
  showCompanyBrand = false,
  productivityMode = false,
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
        backgroundColor: showCompanyBrand
          ? "#0F172A"
          : "#FFFFFF",

        color: showCompanyBrand
          ? "#FFFFFF"
          : productivityMode ? "#071B55" : "#0F172A",

        borderBottom: "1px solid",

        borderColor: showCompanyBrand
          ? "#334155"
          : "#E2E8F0",
      }}
    >
      <Toolbar
        sx={{
          gap: { xs: 1, sm: 2 },
          minHeight: {
            xs: 64,
            sm: showCompanyBrand ? 80 : 64,
          },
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
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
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
            <Typography
              variant="h6"
              sx={{ fontWeight: 600, fontSize: { xs: "1rem", sm: "1.2rem" } }}
            >
              {title}
            </Typography>
          )}
        </Box>

        {/* User Information */}
        <Box
          sx={{
            textAlign: "right",
            display: {
              xs: "none",
              sm: "block",
            },
          }}
        >
          <Typography
            sx={{
              fontWeight: 600,
              fontSize: "0.9rem",
              color: showCompanyBrand
                ? "#FFFFFF"
                : "#0F172A",
            }}
          >
            {user?.fullName}
          </Typography>

          <Typography
            variant="caption"
            sx={{
              color: showCompanyBrand
                ? "#CBD5E1"
                : "text.secondary",
            }}
          >
            {user ? ROLE_LABELS[user.role] ?? user.role : ""}
          </Typography>
        </Box>

        {/* Account Menu Button */}
        <IconButton
          aria-label="Account menu"
          aria-haspopup="menu"
          aria-expanded={Boolean(anchorEl)}
          onClick={(event) =>
            setAnchorEl(event.currentTarget)
          }
          sx={{
            gap: 0.5,
            color: showCompanyBrand
              ? "#CBD5E1"
              : "#64748B",
          }}
        >
          <Avatar
            sx={{
              width: 40,
              height: 40,
              fontSize: "0.9rem",
              fontWeight: 600,

              bgcolor: showCompanyBrand
                ? "#334155"
                : "#DBEAFE",

              color: showCompanyBrand
                ? "#D4B77A"
                : "#1D4ED8",
            }}
          >
            {initials}
          </Avatar>

          <KeyboardArrowDownIcon
            sx={{
              fontSize: 20,
              display: {
                xs: "none",
                sm: "block",
              },
            }}
          />
        </IconButton>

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
