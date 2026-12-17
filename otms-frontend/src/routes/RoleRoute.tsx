import {
  Navigate,
  Outlet,
} from "react-router-dom";

import { useAuth } from
  "../features/auth/hooks/useAuth";

import type {
  RoleType,
} from "../types/common.types";

interface RoleRouteProps {
  allowedRoles: RoleType[];
}

export default function RoleRoute({
  allowedRoles,
}: RoleRouteProps) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "SUPER_ADMIN" && !allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
}
