import { Suspense, useState } from "react";
import { Box } from "@mui/material";
import { Outlet, useLocation } from "react-router-dom";
import LoadingSpinner from "../components/common/LoadingSpinner";
import Sidebar from "./Sidebar";
import Header from "./Header";


const LAUNCHER_ROUTES = new Set(["/osticket"]);
const MASTER_ROUTES = new Set([
  "/roles", "/permissions", "/applications/manage", "/audit-logs",
  "/users", "/departments", "/employees", "/assignments", "/profile",
]);

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const isApplicationsPage = normalizedPath === "/";
  const isMasterPage = MASTER_ROUTES.has(normalizedPath);
  const isOsTicket = normalizedPath === "/osticket";
  const isPerformance = normalizedPath === "/performance" || normalizedPath.startsWith("/performance/");
  const isLauncher = LAUNCHER_ROUTES.has(normalizedPath) || isPerformance;
  const isOutpass =
    normalizedPath === "/outpass" ||
    normalizedPath.startsWith("/outpass/");

  const isVerification =
    normalizedPath === "/verifications" ||
    normalizedPath.startsWith("/verifications/");

  const pageTitle = isApplicationsPage
    ? "SANGHI"
    : isOsTicket
      ? "osTicket"
      : isPerformance
        ? "Performance Reports"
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
        minHeight: "100vh",
        backgroundColor: "#F1F5F9",
      }}
    >
      {/* Application Sidebar */}
      {!isLauncher && (
        <Sidebar
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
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
        <Header
          title={pageTitle}
          showCompanyBrand={isApplicationsPage}
          onMenuClick={
            isLauncher
              ? undefined
              : () => setMobileOpen(true)
          }
        />

        {/* Page Content */}
        <Box
          component="main"
          sx={{
            flexGrow: 1, minWidth: 0,
            boxSizing: "border-box",
            backgroundColor: "#F1F5F9",
            p: {
              xs: 2,
              md: 3,
            },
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
    </Box >
  );
}
