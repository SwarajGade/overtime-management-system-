import type { SvgIconComponent } from "@mui/icons-material";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import AppsOutlinedIcon from "@mui/icons-material/AppsOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import CalculateOutlinedIcon from "@mui/icons-material/CalculateOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import VpnKeyOutlinedIcon from "@mui/icons-material/VpnKeyOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

interface NavigationItem {
  label: string;
  path: string;
  icon: SvgIconComponent;
  section?: "master" | "overtime";
  comingSoon?: boolean;
  permission?: string;
  permissionAnyOf?: string[];
}



export const navigationItems: NavigationItem[] = [
  {
    label: "Applications",
    path: "/",
    icon: AppsOutlinedIcon,
  },
  {
    label: "Role Management",
    path: "/roles",
    icon: AdminPanelSettingsOutlinedIcon,
    permission: "ROLE_VIEW",
    section: "master",
  },
  {
    label: "Permission Management",
    path: "/permissions",
    icon: VpnKeyOutlinedIcon,
    permission: "PERMISSION_VIEW",
    section: "master",
  },
  {
    label: "Application Management",
    path: "/applications/manage",
    icon: AppsOutlinedIcon,
    permission: "APPLICATION_VIEW",
    section: "master",
  },
  {
    label: "Audit Logs",
    path: "/audit-logs",
    icon: HistoryOutlinedIcon,
    permission: "AUDIT_VIEW",
    section: "master",
  },
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: DashboardOutlinedIcon,
    permission: "OT_DASHBOARD_VIEW",
  },
  {
    label: "Users",
    path: "/users",
    icon: PeopleOutlineIcon,
    permissionAnyOf: ["USER_VIEW", "USER_CREATE"],
    section: "master",
  },
  {
    label: "Departments",
    path: "/departments",
    icon: BusinessOutlinedIcon,
    section: "master",
    permission: "DEPARTMENT_VIEW",
  },
  {
    label: "Employees",
    path: "/employees",
    icon: BadgeOutlinedIcon,
    section: "master",
    permission: "EMPLOYEE_VIEW",
  },
  {
    label: "Employee Attendance",
    path: "/master/employee-attendance",
    icon: CalendarMonthOutlinedIcon,
    section: "master",
    permissionAnyOf: [
      "EMPLOYEE_ATTENDANCE_VIEW",
      "EMPLOYEE_ATTENDANCE_EXPORT",
      "ATTENDANCE_VERIFICATION_VIEW",
      "ATTENDANCE_VERIFICATION_UPDATE",
    ],
  },
  {
    label: "Excel Importer",
    path: "/master/excel-importer",
    icon: UploadFileOutlinedIcon,
    section: "master",
  },
  {
    label: "Assignments",
    path: "/assignments",
    icon: AccountTreeOutlinedIcon,
    permissionAnyOf: ["EMPLOYEE_ASSIGN", "ASSIGNMENT_SCOPE_ALL_READ"],
    section: "master",
  },
  {
    label: "My Employees",
    path: "/my-employees",
    icon: PeopleOutlineIcon,
    permissionAnyOf: ["WORKFORCE_SCOPE_ALL", "OT_REQUEST_CREATE", "OT_REQUEST_UPDATE", "OT_REQUEST_SUBMIT", "OT_PRODUCTION_APPROVE"],
    section: "master",
  },
  {
    label: "Create Overtime",
    path: "/overtime/create",
    icon: AddCircleOutlineIcon,
    permission: "OT_REQUEST_CREATE",
    section: "overtime",
  },
  {
    label: "OT Requests",
    path: "/overtime/requests",
    icon: AssignmentOutlinedIcon,
    permission: "OT_REQUEST_VIEW",
    section: "overtime",
  },
  {
    label: "Production Approvals",
    path: "/approvals/production",
    icon: FactCheckOutlinedIcon,
    permissionAnyOf: ["OT_PRODUCTION_APPROVE", "OT_PRODUCTION_REJECT"],
    section: "overtime",
  },
  {
    label: "General Manager Approvals",
    path: "/approvals/general-manager",
    icon: VerifiedOutlinedIcon,
    permissionAnyOf: ["OT_GENERAL_MANAGER_APPROVE", "OT_GENERAL_MANAGER_REJECT"],
    section: "overtime",
  },
  {
    label: "Final Approvals",
    path: "/approvals/management",
    icon: VerifiedOutlinedIcon,
    permissionAnyOf: ["OT_MANAGEMENT_APPROVE", "OT_MANAGEMENT_REJECT"],
    section: "overtime",
  },
  {
    label: "OT Generation",
    path: "/approvals/verification",
    icon: VerifiedOutlinedIcon,
    permission: "OT_VERIFICATION_VIEW",
    section: "overtime",
  },
  {
    label: "Overtime Calculation",
    path: "/overtime/calculations",
    icon: CalculateOutlinedIcon,
    section: "overtime",
    permissionAnyOf: [
      "OT_CALCULATION_VIEW",
      "OT_CALCULATION_JOB_VIEW",
    ],
  },
  {
    label: "Reports",
    path: "/reports",
    icon: AssessmentOutlinedIcon,
    permission: "OT_REPORT_VIEW",
  },
];
