import { Suspense, useState } from "react";

import { Box } from "@mui/material";

import { Outlet, useLocation } from "react-router-dom";

import LoadingSpinner from "../components/common/LoadingSpinner";
import Sidebar from "./Sidebar";
import Header from "./Header";

// Application pages that do not require the OTMS sidebar
const LAUNCHER_ROUTES = [
  "/",
  "/osticket",
];

export default function DashboardLayout() {
  const { pathname } = useLocation();

  const normalizedPath = pathname.replace(/\/+$/, "") || "/";

  const isLauncher = LAUNCHER_ROUTES.includes(normalizedPath);

  const isOutpass =
    normalizedPath === "/outpass" ||
    normalizedPath.startsWith("/outpass/");

  const pageTitle = isLauncher
    ? "Applications"
    : isOutpass
      ? "Outpass Management System"
      : "Overtime Management System";

  const [mobileOpen, setMobileOpen] =  useState(false);

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
      }}
    >
      {!isLauncher && (
        <Sidebar
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />
      )}

      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Header
          title={pageTitle}
          onMenuClick={isLauncher ? undefined : () => setMobileOpen(true)}
        />

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            p: {
              xs: 2,
              md: 3,
            },
            ...(isLauncher ? { maxWidth: 1400, mx: "auto", width: "100%", } : {}),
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