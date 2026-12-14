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

import MenuIcon from
  "@mui/icons-material/Menu";

import PersonOutlineIcon from
  "@mui/icons-material/PersonOutlined";

import LogoutIcon from
  "@mui/icons-material/Logout";

import { useNavigate } from "react-router-dom";

import { useAuth } from
  "../features/auth/hooks/useAuth";

import { ROLE_LABELS } from
  "../config/constants";

interface HeaderProps {
  onMenuClick?: () => void;
  title?: string;
}

export default function Header({
  onMenuClick,
  title = "Overtime Management System",
}: HeaderProps) {
  const navigate = useNavigate();

  const { user, logout } = useAuth();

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
        borderBottom: "1px solid #E2E8F0",
      }}
    >
      <Toolbar sx={{ gap: 2 }}>

        {onMenuClick && <IconButton
          aria-label="Open navigation"
          onClick={onMenuClick}
          sx={{
            display: {
              md: "none",
            },
          }}
        >
          <MenuIcon />
        </IconButton>}

        <Typography
          variant="h6"
          sx={{
            flexGrow: 1,
            fontSize: {
              xs: "1rem",
              sm: "1.2rem",
            },
          }}
        >
          {title}
        </Typography>

        <Box
          sx={{
            textAlign: "right",
            display: {
              xs: "none",
              sm: "block",
            },
          }}
        >
<Typography sx={{ fontWeight: 600 }}>
  {user?.fullName}
</Typography>

          <Typography
            variant="caption"
            color="text.secondary"
          >
            {user ? ROLE_LABELS[user.role] : ""}
          </Typography>
        </Box>

        <IconButton
          aria-label="Account menu"
          onClick={(event) =>
            setAnchorEl(event.currentTarget)
          }
        >
          <Avatar
            sx={{
              bgcolor: "#DBEAFE",
              color: "#1D4ED8",
            }}
          >
            {initials}
          </Avatar>
        </IconButton>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
        >
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              navigate("/profile");
            }}
          >
            <ListItemIcon>
              <PersonOutlineIcon />
            </ListItemIcon>

            My Profile
          </MenuItem>

          <Divider />

          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              logout();
            }}
          >
            <ListItemIcon>
              <LogoutIcon />
            </ListItemIcon>

            Logout
          </MenuItem>
        </Menu>

      </Toolbar>
    </AppBar>
  );
}
