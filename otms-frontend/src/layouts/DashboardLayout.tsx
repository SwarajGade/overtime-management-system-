import { Suspense, useState } from "react";

import { Box } from "@mui/material";

import { Outlet, useLocation } from "react-router-dom";

import LoadingSpinner from "../components/common/LoadingSpinner";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const isLauncher = pathname === "/";
  const [mobileOpen, setMobileOpen] =
    useState(false);

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
      }}
    >
      {!isLauncher && <Sidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />}

      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Header
          title={isLauncher ? "Applications" : "Overtime Management System"}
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
            ...(isLauncher ? { maxWidth: 1400, mx: "auto", width: "100%" } : {}),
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
