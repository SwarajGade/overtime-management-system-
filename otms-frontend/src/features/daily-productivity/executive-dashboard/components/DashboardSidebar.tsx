
import { NavLink } from "react-router-dom";

import {
    AppsRounded,
    BarChartRounded,
    DashboardRounded,
    FileUploadRounded,
    GroupsRounded,
    LogoutRounded,
    SettingsRounded,
    WorkspacePremiumRounded,
} from "@mui/icons-material";

import { Box, Typography } from "@mui/material";

const navigationItems = [
  {
    label: "Dashboard",
    icon: DashboardRounded,
    path: "/daily-productivity/executive-dashboard",
  },
  {
    label: "Applications",
    icon: AppsRounded,
    path: "/",
  },
  {
    label: "Import Production",
    icon: FileUploadRounded,
    path: "/daily-productivity/import",
  },
  {
    label: "Live Rankings",
    icon: WorkspacePremiumRounded,
    path: "/daily-productivity/rankings",
  },
  {
    label: "Work Types",
    icon: GroupsRounded,
    path: "/daily-productivity/work-types",
  },
  {
    label: "Reports",
    icon: BarChartRounded,
    path: "/daily-productivity",
  },
  {
    label: "Settings",
    icon: SettingsRounded,
    path: "/daily-productivity/settings",
  },
];

export default function DashboardSidebar() {
  return (
    <Box component="aside" className="executive-sidebar">

      {/* BRAND */}
      <Box className="executive-brand">
        <Box className="executive-brand-symbol">
          S
        </Box>

        <Box>
          <Typography className="executive-brand-name">
            SANGHI
          </Typography>

          <Typography className="executive-brand-caption">
            ENTERPRISE WORKSPACE
          </Typography>
        </Box>
      </Box>

      {/* NAVIGATION */}
      <Box component="nav" className="executive-navigation">

        {navigationItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.label}
              to={item.path}
              end
              className={({ isActive }) =>
                `executive-nav-item ${
                  isActive ? "active" : ""
                }`
              }
            >
              <Icon />

              <Typography component="span">
                {item.label}
              </Typography>
            </NavLink>
          );
        })}

      </Box>

      {/* SIDEBAR BOTTOM */}
      <Box className="executive-sidebar-bottom">

        <Box className="executive-sidebar-motto">
          Be Productive...
          <br />
          Be the Best...
        </Box>

        {/* ORIGINAL REFERENCE GROWTH IMAGE */}
        <Box
          className="executive-sidebar-graphic"
          role="img"
          aria-label="Team success and continuous growth"
        />

        {/* LOGOUT */}
        <NavLink
          to="/"
          end
          className="executive-logout"
        >
          <LogoutRounded />

          <Typography component="span">
            Logout
          </Typography>
        </NavLink>

      </Box>

    </Box>
  );
}
