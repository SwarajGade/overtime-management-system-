import { Box, useMediaQuery, useTheme } from "@mui/material";
import { Suspense, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import LoadingSpinner from "../components/common/LoadingSpinner";
import Header from "./Header";
import Sidebar from "./Sidebar";

import {
  isMasterRoute,
  matchesRoute,
  normalizePath,
} from "../config/applicationRoutes";

const LAUNCHER_ROUTES = new Set(["/osticket"]);

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const normalizedPath = normalizePath(pathname);
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  const isExecutiveDashboard =
    normalizedPath === "/daily-productivity/executive-dashboard";

  const isApplicationsPage = normalizedPath === "/";
  const isMasterPage = isMasterRoute(normalizedPath);
  const isOsTicket = normalizedPath === "/osticket";
  const isPerformance = matchesRoute(normalizedPath, "/performance");
  const isDailyProductivity = matchesRoute(
    normalizedPath,
    "/daily-productivity",
  );
  const isLauncher = LAUNCHER_ROUTES.has(normalizedPath);
  const isOutpass = matchesRoute(normalizedPath, "/outpass");
  const isVerification = matchesRoute(normalizedPath, "/verifications");

  const handleSidebarToggle = () => {
    if (isDesktop) {
      setSidebarOpen((previous) => !previous);
    } else {
      setMobileOpen(true);
    }
  };

  const pageTitle = isApplicationsPage
    ? "SANGHI"
    : isOsTicket
      ? "osTicket"
      : isPerformance
        ? "Performance Reports"
        : isDailyProductivity
          ? "Daily Productivity"
          : isOutpass
            ? "Outpass Management System"
            : isVerification
              ? "Verifications"
              : isMasterPage
                ? "SANGHI Master"
                : "Overtime Management System";

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: isExecutiveDashboard ? "100dvh" : "100vh",
        height: isExecutiveDashboard ? "100dvh" : "auto",
        overflow: isExecutiveDashboard ? "hidden" : "visible",
        backgroundColor: isExecutiveDashboard ? "#020b20" : "#F1F5F9",
      }}
    >
      {!isLauncher && !isExecutiveDashboard && (
        <Sidebar
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
          desktopOpen={sidebarOpen}
        />
      )}

      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          overflow: isExecutiveDashboard ? "hidden" : "visible",
        }}
      >
        {!isExecutiveDashboard && (
          <Header
            title={pageTitle}
            showCompanyBrand={isApplicationsPage}
            onMenuClick={
              isLauncher ? undefined : handleSidebarToggle
            }
          />
        )}

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            minWidth: 0,
            minHeight: 0,
            boxSizing: "border-box",
            backgroundColor: isExecutiveDashboard
              ? "#020b20"
              : "#F1F5F9",
            p: isExecutiveDashboard
              ? 0
              : { xs: 2, md: 3 },
            overflow: isExecutiveDashboard ? "hidden" : "auto",
            ...(isLauncher
              ? {
                  maxWidth: 1400,
                  mx: "auto",
                  width: "100%",
                }
              : {}),
          }}
        >
          <Suspense fallback={<LoadingSpinner />}>
            <Outlet />
          </Suspense>
        </Box>
      </Box>
    </Box>
  );
}
