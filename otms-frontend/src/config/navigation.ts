import type { SvgIconComponent } from "@mui/icons-material";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlined";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import AppsOutlinedIcon from "@mui/icons-material/AppsOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined"
import VpnKeyOutlinedIcon from "@mui/icons-material/VpnKeyOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";

import type {
  RoleType,
} from "../types/common.types";

interface NavigationItem {
  label: string;
  path: string;
  icon: SvgIconComponent;
  roles: RoleType[];
  section?: "master" | "overtime";
  comingSoon?: boolean;
  permission?: string;
  permissionAnyOf?: string[];
}


const ALL_ROLES: RoleType[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "SUPERVISOR",
  "PRODUCTION_MANAGER",
  "GENERAL_MANAGER",
  "MANAGEMENT",
  "EMPLOYEE",
];

export const navigationItems: NavigationItem[] = [
  {
    label: "Applications",
    path: "/",
    icon: AppsOutlinedIcon,
    roles: ALL_ROLES,
  },
  {
    label: "Role Management",
    path: "/roles",
    icon: AdminPanelSettingsOutlinedIcon,
    roles: ["SUPER_ADMIN"],
    permission: "ROLE_VIEW",
    section: "master",
  },
  {
    label: "Permission Management",
    path: "/permissions",
    icon: VpnKeyOutlinedIcon,
    roles: ["SUPER_ADMIN"],
    permission: "PERMISSION_VIEW",
    section: "master",
  },
  {
    label: "Application Management",
    path: "/applications/manage",
    icon: AppsOutlinedIcon,
    roles: ["SUPER_ADMIN"],
    permission: "APPLICATION_VIEW",
    section: "master",
  },
  {
    label: "Audit Logs",
    path: "/audit-logs",
    icon: HistoryOutlinedIcon,
    roles: ["SUPER_ADMIN"],
    permission: "AUDIT_VIEW",
    section: "master",
  },
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: DashboardOutlinedIcon,
    roles: ALL_ROLES,
    permission: "OT_DASHBOARD_VIEW",
  },
  {
    label: "Users",
    path: "/users",
    icon: PeopleOutlineIcon,
    roles: ["SUPER_ADMIN","ADMIN"],
    permissionAnyOf: ["USER_VIEW", "USER_CREATE"],
    section: "master",
  },
  {
    label: "Departments",
    path: "/departments",
    icon: BusinessOutlinedIcon,
    roles: ["ADMIN","SUPER_ADMIN"],
    section: "master",
    permission: "DEPARTMENT_VIEW",
  },
  {
    label: "Employees",
    path: "/employees",
    icon: BadgeOutlinedIcon,
    roles: ["ADMIN","SUPER_ADMIN", "MANAGEMENT"],
    section: "master",
    permission: "EMPLOYEE_VIEW",
  },
  {
    label: "Assignments",
    path: "/assignments",
    icon: AccountTreeOutlinedIcon,
    roles: ["ADMIN","SUPER_ADMIN"],
    permissionAnyOf: ["EMPLOYEE_ASSIGN", "ASSIGNMENT_SCOPE_ALL_READ"],
    section: "master",
  },
  {
    label: "My Employees",
    path: "/my-employees",
    icon: PeopleOutlineIcon,
    roles: ["SUPERVISOR"],
    permissionAnyOf: ["WORKFORCE_SCOPE_ALL", "OT_REQUEST_CREATE", "OT_REQUEST_UPDATE", "OT_REQUEST_SUBMIT", "OT_PRODUCTION_APPROVE"],
    section: "master",
  },
  {
    label: "Create Overtime",
    path: "/overtime/create",
    icon: AddCircleOutlineIcon,
    roles: ["ADMIN","SUPER_ADMIN", "SUPERVISOR"],
    permission: "OT_REQUEST_CREATE",
    section: "overtime",
  },
  {
    label: "OT Requests",
    path: "/overtime/requests",
    icon: AssignmentOutlinedIcon,
    roles: ["ADMIN","SUPER_ADMIN","SUPERVISOR"],
    permission: "OT_REQUEST_VIEW",
    section: "overtime",
  },
  {
    label: "Production Approvals",
    path: "/approvals/production",
    icon: FactCheckOutlinedIcon,
    roles: [],
    permissionAnyOf: ["OT_PRODUCTION_APPROVE", "OT_PRODUCTION_REJECT"],
    section: "overtime",
  },
  {
    label: "General Manager Approvals",
    path: "/approvals/general-manager",
    icon: VerifiedOutlinedIcon,
    roles: [],
    permissionAnyOf: ["OT_GENERAL_MANAGER_APPROVE", "OT_GENERAL_MANAGER_REJECT"],
    section: "overtime",
  },
  {
    label: "Final Approvals",
    path: "/approvals/management",
    icon: VerifiedOutlinedIcon,
    roles: [],
    permissionAnyOf: ["OT_MANAGEMENT_APPROVE", "OT_MANAGEMENT_REJECT"],
    section: "overtime",
  },
  {
    label: "OT Verification",
    path: "/approvals/verification",
    icon: VerifiedOutlinedIcon,
    roles: [],
    permission: "OT_VERIFICATION_VIEW",
    section: "overtime",
  },
  {
    label: "Reports",
    path: "/reports",
    icon: AssessmentOutlinedIcon,
    roles: ALL_ROLES,
    permission: "OT_REPORT_VIEW",
  },
];
