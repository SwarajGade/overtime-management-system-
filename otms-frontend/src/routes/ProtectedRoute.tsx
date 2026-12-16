import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  Stack,
} from "@mui/material";

import { useAuth } from
  "../features/auth/hooks/useAuth";

import LoadingSpinner from
  "../components/common/LoadingSpinner";
import { canAccessPath } from "../config/access";

export default function ProtectedRoute() {
  const {
    isAuthenticated,
    isInitializing,
    sessionError,
    restoreSession,
    logout,
    user,
  } = useAuth();

  const location = useLocation();

  if (isInitializing) {
    return (
      <LoadingSpinner message="Verifying session..." />
    );
  }

  if (sessionError) {
    return (
      <Box sx={{ maxWidth: 500, mx: "auto", mt: 10 }}>
        <Alert severity="error">
          {sessionError}
        </Alert>

        <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
          <Button
            variant="contained"
            onClick={() => void restoreSession()}
          >
            Retry
          </Button>

          <Button onClick={logout}>
            Sign out
          </Button>
        </Stack>
      </Box>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  const changePath = "/change-password";
  if (user?.passwordChangeRequired && location.pathname !== changePath) {
    return <Navigate to={changePath} replace />;
  }
  if (!user?.passwordChangeRequired && location.pathname === changePath) {
    return <Navigate to="/" replace />;
  }
  if (!canAccessPath(user, location.pathname)) {
    return <Navigate to="/403" replace />;
  }
  return <Outlet />;
}
