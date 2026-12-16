import {
  Navigate,
  Outlet,
} from "react-router-dom";

import { useAuth } from
  "../features/auth/hooks/useAuth";

import type {
  RoleType,
} from "../types/common.types";
import { useLocation } from "react-router-dom";
import { canAccessPath } from "../config/access";

interface RoleRouteProps {
  allowedRoles: RoleType[];
}

export default function RoleRoute({
  allowedRoles,
}: RoleRouteProps) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!canAccessPath(user, pathname)) {
    return <Navigate to="/403" replace />;
  }

  void allowedRoles;

  return <Outlet />;
}
