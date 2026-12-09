import {
  Navigate,
  Outlet,
} from "react-router-dom";

import { useAuth } from
  "../features/auth/hooks/useAuth";

import LoadingSpinner from
  "../components/common/LoadingSpinner";

export default function PublicRoute() {
  const {
    isAuthenticated,
    isInitializing,
  } = useAuth();

  if (isInitializing) {
    return <LoadingSpinner />;
  }

  if (isAuthenticated) {
    return (
      <Navigate to="/dashboard" replace />
    );
  }

  return <Outlet />;
}