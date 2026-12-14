import { useEffect, useState } from "react";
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
  Collapse,
} from "@mui/material";

import AccessTimeIcon from "@mui/icons-material/AccessTime";
import LogoutIcon from "@mui/icons-material/Logout";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../features/auth/hooks/useAuth";
import { navigationItems } from "../config/navigation";
import { ROLE_LABELS } from "../config/constants";
import { Chip } from "@mui/material";
import ExitToAppOutlinedIcon from "@mui/icons-material/ExitToAppOutlined";
import { outpassNavigationItems } from "../features/outpass/config/outpassNavigation";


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
  const { pathname } = useLocation();
  const [expanded, setExpanded] = useState({
    master: false,
    overtime: false,
  });
  const isOutpass =
    pathname === "/outpass" ||
    pathname.startsWith("/outpass/");

  const items = navigationItems.filter(
    (item) =>
      user && item.roles.includes(user.role)
  );

  const outpassItems = outpassNavigationItems.filter(
    (item) => user && item.roles.includes(user.role)
  );
  const directItems = items.filter((item) => !item.section);
  const masterItems = items.filter((item) => item.section === "master");
  const overtimeItems = items.filter((item) => item.section === "overtime");

  useEffect(() => {
    const current = navigationItems.find((item) => item.path === pathname &&
      user && item.roles.includes(user.role));
    const section = current?.section ||
      (pathname.startsWith("/overtime/") || pathname.startsWith("/approvals/")
        ? "overtime" : undefined);
    if (section) {
      setExpanded((previous) => ({ ...previous, [section]: true }));
    }
  }, [pathname, user]);

  const itemStyles = {
    borderRadius: 1,
    mb: 0.5,
    color: "#CBD5E1",
    "&.active": { backgroundColor: "#2563EB", color: "#FFFFFF" },
    "&:hover": { backgroundColor: "#1E293B" },
    "&.active:hover": { backgroundColor: "#1D4ED8" },
  };

  function renderItem(item: (typeof navigationItems)[number], nested = false) {
    const Icon = item.icon;

    // Upcoming features
    if (item.comingSoon) {
      return (
        <ListItemButton key={`${item.path}-${item.label}`} disabled
          sx={{ ...itemStyles, pl: nested ? 4 : 2, "&.Mui-disabled": { opacity: 0.7, }, }} >
          <ListItemIcon sx={{ color: "inherit", minWidth: 40, }} >
            <Icon />
          </ListItemIcon>

          <ListItemText
            primary={item.label}
            secondary={
              <Chip label="Coming soon" size="small" variant="outlined"
                sx={{ mt: 0.5, height: 18, fontSize: "10px", fontWeight: 500, color: "#FBBF24", borderColor: "#FBBF24", }} />
            }
            slotProps={{
              secondary: {
                component: "div",
              },
            }}
          />
        </ListItemButton>
      );
    }

    // Available features
    return (
      <ListItemButton key={`${item.path}-${item.label}`} component={NavLink}
        to={item.path} end={item.path === "/"} onClick={onClose}
        sx={{ ...itemStyles, pl: nested ? 4 : 2, }}
      >
        <ListItemIcon
          sx={{ color: "inherit", minWidth: 40, }}
        >
          <Icon />
        </ListItemIcon>
        <ListItemText primary={item.label} />
      </ListItemButton>
    );
  }


  function renderSection(key: "master" | "overtime", label: string,
    Icon: typeof BusinessOutlinedIcon, sectionItems: typeof items) {
    if (!sectionItems.length) return null;
    const isOpen = expanded[key];
    const isActive = sectionItems.some((item) => item.path === pathname);
    return <Box key={key}>
      <ListItemButton onClick={() => setExpanded((previous) => ({ ...previous, [key]: !previous[key] }))}
        aria-expanded={isOpen}
        sx={{ ...itemStyles, color: isActive ? "#FFFFFF" : "#CBD5E1", fontWeight: isActive ? 600 : 400 }}>
        <ListItemIcon sx={{ color: "inherit", minWidth: 40 }}><Icon /></ListItemIcon>
        <ListItemText primary={label} />
        {isOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
      </ListItemButton>
      <Collapse in={isOpen} timeout="auto" unmountOnExit>
        <List component="div" disablePadding>
          {sectionItems.map((item) => renderItem(item, true))}
        </List>
      </Collapse>
    </Box>;
  }


  const drawerContent = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Application branding */}
      <Toolbar sx={{ gap: 1.5, flexShrink: 0 }}>
        {isOutpass ? (
          <ExitToAppOutlinedIcon
            sx={{ color: "#86EFAC" }}
          />
        ) : (
          <AccessTimeIcon
            sx={{ color: "#93C5FD" }}
          />
        )}

        <Typography variant="h6">
          {isOutpass ? "Outpass Management" : "OTMS"}
        </Typography>
      </Toolbar>

      <Divider sx={{ borderColor: "#334155" }} />

      {/* Logged-in user role */}
      <Box sx={{ px: 3, py: 2, flexShrink: 0 }}>
        <Typography
          variant="caption"
          sx={{ color: "#94A3B8" }}
        >
          {user ? ROLE_LABELS[user.role] : ""}
        </Typography>
      </Box>

      {/* Application-specific navigation */}
      <List
        sx={{
          px: 1.5,
          flexGrow: 1,
          overflowY: "auto",
          overflowX: "hidden",
          minHeight: 0,
        }}
      >
        {isOutpass ? (
          <>
            {outpassItems.map((item) =>
              renderItem(item)
            )}
          </>
        ) : (
          <>
            {directItems.map((item) =>
              renderItem(item)
            )}

            {renderSection(
              "master",
              "Master",
              BusinessOutlinedIcon,
              masterItems
            )}

            {renderSection(
              "overtime",
              "Overtime",
              AccessTimeOutlinedIcon,
              overtimeItems
            )}
          </>
        )}
      </List>

      <Divider sx={{ borderColor: "#334155" }} />

      {/* Logout */}
      <List sx={{ p: 1.5, flexShrink: 0 }}>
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
