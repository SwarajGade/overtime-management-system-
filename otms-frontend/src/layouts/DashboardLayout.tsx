import { Box, useMediaQuery, useTheme } from "@mui/material";
import { createContext, Suspense, useState } from "react";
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

export interface DashboardLayoutOutletContext {
  onMenuClick: () => void;
}

export const DashboardLayoutContext = createContext<DashboardLayoutOutletContext | null>(null);

export default function DashboardLayout() {
  const { pathname } = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);

  const normalizedPath = normalizePath(pathname);
  const theme = useTheme();

  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const handleSidebarToggle = () => {
    if (isDesktop) {
      setSidebarOpen((previous) => !previous);
    } else {
      setMobileOpen(true);
    }
  };
  // Application launcher
  const isApplicationsPage = normalizedPath === "/";

  // Master module
  const isMasterPage = isMasterRoute(normalizedPath);

  // External application pages
  const isOsTicket = normalizedPath === "/osticket";

  // Performance module
  const isPerformance = matchesRoute(
    normalizedPath,
    "/performance",
  );

  // Daily Productivity module
  const isDailyProductivity = matchesRoute(
    normalizedPath,
    "/daily-productivity",
  );

  const isLauncher = LAUNCHER_ROUTES.has(normalizedPath);

  // Outpass module
  const isOutpass = matchesRoute(
    normalizedPath,
    "/outpass",
  );

  // Verification module
  const isVerification = matchesRoute(
    normalizedPath,
    "/verifications",
  );

  // Determine application header title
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
    <DashboardLayoutContext.Provider value={{ onMenuClick: handleSidebarToggle }}>
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        backgroundColor: isDailyProductivity ? "#F1F4F9" : "#F1F5F9",
      }}
    >
      {/* Application Sidebar */}
      {!isLauncher && (
        <Sidebar
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
          desktopOpen={sidebarOpen}
        />
      )}

      {/* Main Layout */}
      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Application Header */}
        {!isDailyProductivity && (
          <Header
            title={pageTitle}
            showCompanyBrand={isApplicationsPage}
            onMenuClick={isLauncher ? undefined : handleSidebarToggle}
          />
        )}

        {/* Page Content */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            minWidth: 0,
            boxSizing: "border-box",
            backgroundColor: isDailyProductivity ? "#061638" : "#F1F5F9",
            p: isDailyProductivity ? 0 : { xs: 2, md: 3 },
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
    </DashboardLayoutContext.Provider>
  );
}
