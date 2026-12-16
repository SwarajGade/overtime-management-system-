import type { AuthUser } from "../types/auth.types";
import type { PermissionCode } from "../features/users/types/permissions";

export function hasPermission(user: AuthUser | null, permission: PermissionCode): boolean {
  return !!user && (user.fullAccess || user.permissions?.includes(permission));
}

export function canAccessPath(user: AuthUser | null, path: string): boolean {
  if (!user) return false;
  if (["/", "/profile", "/403", "/change-password"].includes(path)) return true;
  if (user.fullAccess) return true;
  const permissions = user.permissions ?? [];
  if (path === "/outpass/dashboard") return permissions.some((code) => code.startsWith("OUTPASS_"));
  if (path === "/outpass/types") return hasPermission(user, "OUTPASS_TYPES_VIEW");
  if (path === "/dashboard") return hasPermission(user, "OTMS_DASHBOARD_VIEW");
  if (path === "/users") return hasPermission(user, "OTMS_USERS_VIEW");
  if (path === "/departments") return hasPermission(user, "OTMS_DEPARTMENTS_VIEW");
  if (path === "/employees") return hasPermission(user, "OTMS_EMPLOYEES_VIEW");
  if (path === "/assignments") return hasPermission(user, "OTMS_ASSIGNMENTS_VIEW");
  if (path === "/my-employees") return hasPermission(user, "OTMS_ASSIGNED_EMPLOYEES_VIEW");
  if (path === "/overtime/create") return hasPermission(user, "OTMS_OVERTIME_CREATE");
  if (/^\/overtime\/\d+\/edit$/.test(path)) return hasPermission(user, "OTMS_OVERTIME_REQUEST_EDIT");
  if (path === "/overtime/requests") return hasPermission(user, "OTMS_OVERTIME_REQUEST_VIEW");
  if (path === "/approvals/production") return hasPermission(user, "OTMS_PRODUCTION_APPROVE");
  if (path === "/approvals/general-manager") return hasPermission(user, "OTMS_GENERAL_MANAGER_APPROVE");
  if (path === "/approvals/management") return hasPermission(user, "OTMS_FINAL_APPROVE");
  if (path === "/reports") return hasPermission(user, "OTMS_REPORTS_VIEW");
  return false;
}
