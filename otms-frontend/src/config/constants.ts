import type {
  OvertimeStatus,
} from "../types/common.types";

export const APP_NAME = "Overtime Management System";

export const APP_SHORT_NAME = "OTMS";

export const SUPER_ADMIN_ROLE = "SUPER_ADMIN";

export const DEFAULT_PAGE_SIZE = 20;

export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Administrator",
  SUPERVISOR: "Supervisor",
  PRODUCTION_MANAGER: "Production Manager",
  GENERAL_MANAGER: "General Manager",
  MANAGEMENT: "Management",
  EMPLOYEE: "Employee",
};

export const OVERTIME_STATUS_LABELS:
  Record<OvertimeStatus, string> = {
    DRAFT: "Draft",
    PENDING_PRODUCTION_APPROVAL:
      "Pending Production Approval",
    PRODUCTION_REJECTED: "Production Rejected",
    PENDING_GENERAL_MANAGER_APPROVAL: "Pending General Manager Approval",
    GENERAL_MANAGER_REJECTED: "General Manager Rejected",
    PENDING_MANAGEMENT_APPROVAL:
      "Pending Management Approval",
    MANAGEMENT_REJECTED: "Management Rejected",
    APPROVED: "Approved",
  };

export const ROUTES = {
  LOGIN: "/login",
  DASHBOARD: "/dashboard",
  Roles: "/roles",
  USERS: "/users",
  DEPARTMENTS: "/departments",
  EMPLOYEES: "/employees",
  ASSIGNMENTS: "/assignments",
  MY_EMPLOYEES: "/my-employees",
  OVERTIME_CREATE: "/overtime/create",
  OVERTIME_REQUESTS: "/overtime/requests",
  PRODUCTION_APPROVAL: "/approvals/production",
  MANAGEMENT_APPROVAL: "/approvals/management",
  REPORTS: "/reports",
  PROFILE: "/profile",
  FORBIDDEN: "/403",
} as const;
