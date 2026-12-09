import {
  Box,
  Drawer,
  Toolbar,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
} from "@mui/material";

import AccessTimeIcon from
  "@mui/icons-material/AccessTime";

import LogoutIcon from
  "@mui/icons-material/Logout";

import { NavLink } from "react-router-dom";

import { useAuth } from
  "../features/auth/hooks/useAuth";

import { navigationItems } from
  "../config/navigation";

import { ROLE_LABELS } from
  "../config/constants";

export const DRAWER_WIDTH = 250;

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({
  mobileOpen,
  onClose,
}: SidebarProps) {
  const { user, logout } = useAuth();

  const items = navigationItems.filter(
    (item) =>
      user && item.roles.includes(user.role)
  );

  const drawerContent = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Toolbar sx={{ gap: 1.5 }}>
        <AccessTimeIcon sx={{ color: "#93C5FD" }} />

        <Typography variant="h6">
          OTMS
        </Typography>
      </Toolbar>

      <Divider sx={{ borderColor: "#334155" }} />

      <Box sx={{ px: 3, py: 2 }}>
        <Typography
          variant="caption"
          sx={{ color: "#94A3B8" }}
        >
          {user ? ROLE_LABELS[user.role] : ""}
        </Typography>
      </Box>

      <List sx={{ px: 1.5, flexGrow: 1 }}>
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <ListItemButton
              key={item.path}
              component={NavLink}
              to={item.path}
              onClick={onClose}
              sx={{
                borderRadius: 1,
                mb: 0.5,
                color: "#CBD5E1",

                "&.active": {
                  backgroundColor: "#2563EB",
                  color: "#FFFFFF",
                },

                "&:hover": {
                  backgroundColor: "#1E293B",
                },

                "&.active:hover": {
                  backgroundColor: "#1D4ED8",
                },
              }}
            >
              <ListItemIcon
                sx={{
                  color: "inherit",
                  minWidth: 40,
                }}
              >
                <Icon />
              </ListItemIcon>

              <ListItemText
                primary={item.label}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Divider sx={{ borderColor: "#334155" }} />

      <List sx={{ p: 1.5 }}>
        <ListItemButton
          onClick={logout}
          sx={{
            borderRadius: 1,
            color: "#CBD5E1",
          }}
        >
          <ListItemIcon sx={{ color: "inherit" }}>
            <LogoutIcon />
          </ListItemIcon>

          <ListItemText primary="Logout" />
        </ListItemButton>
      </List>
    </Box>
  );

  const paperStyles = {
    width: DRAWER_WIDTH,
    boxSizing: "border-box",
    backgroundColor: "#0F172A",
    color: "#FFFFFF",
  };

  return (
    <Box
      component="nav"
      sx={{
        width: { md: DRAWER_WIDTH },
        flexShrink: { md: 0 },
      }}
    >
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onClose}
        sx={{
          display: {
            xs: "block",
            md: "none",
          },
          "& .MuiDrawer-paper": paperStyles,
        }}
      >
        {drawerContent}
      </Drawer>

      <Drawer
        variant="permanent"
        sx={{
          display: {
            xs: "none",
            md: "block",
          },
          "& .MuiDrawer-paper": paperStyles,
        }}
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
}