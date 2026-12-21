
import type { SvgIconComponent } from "@mui/icons-material";
import type { RoleType } from "../../../types/common.types";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import QrCodeScannerOutlinedIcon from "@mui/icons-material/QrCodeScannerOutlined";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import AppsOutlinedIcon from "@mui/icons-material/AppsOutlined";

interface OutpassNavigationItem {
  label: string;
  path: string;
  icon: SvgIconComponent;
  roles: RoleType[];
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

export const outpassNavigationItems:
  OutpassNavigationItem[] = [
    {
      label: "Applications",
      path: "/",
      icon: AppsOutlinedIcon,
      roles: ALL_ROLES,
    },
    {
      label: "Dashboard",
      path: "/outpass/dashboard",
      icon: DashboardOutlinedIcon,
      roles: ALL_ROLES,
      permission: "OUTPASS_REPORT_VIEW",
    },
    {
      label: "Create Outpass",
      path: "/outpass/create",
      icon: AddCircleOutlineIcon,
      roles: ALL_ROLES,
      permission: "OUTPASS_REQUEST_CREATE",
    },
    {
      label: "Outpass Requests",
      path: "/outpass/requests",
      icon: AssignmentOutlinedIcon,
      roles: ALL_ROLES,
      permission: "OUTPASS_REQUEST_VIEW",
    },
    {
      label: "Approvals",
      path: "/outpass/approvals",
      icon: FactCheckOutlinedIcon,
      roles: [
        "ADMIN",
        "SUPER_ADMIN",
        "PRODUCTION_MANAGER",
        "GENERAL_MANAGER",
        "MANAGEMENT",
      ],
      permission: "OUTPASS_APPROVE",
    },
    {
      label: "Checking Centre",
      path: "/outpass/verification",
      icon: VerifiedOutlinedIcon,
      roles: ["ADMIN", "SUPER_ADMIN"],
      permission: "OUTPASS_VERIFY",
    },
    {
      label: "Gate Entry / Exit",
      path: "/outpass/gate",
      icon: QrCodeScannerOutlinedIcon,
      roles: ALL_ROLES,
      permission: "OUTPASS_GATE",
    },
    {
      label: "Currently Outside",
      path: "/outpass/outside",
      icon: PeopleOutlinedIcon,
      roles: ["ADMIN", "SUPER_ADMIN", "MANAGEMENT"],
      permission: "OUTPASS_REQUEST_VIEW",
    },
    {
      label: "Reports",
      path: "/outpass/reports",
      icon: AssessmentOutlinedIcon,
      roles: ["ADMIN", "SUPER_ADMIN", "MANAGEMENT"],
      permissionAnyOf: ["OUTPASS_REPORT_VIEW", "OUTPASS_REPORT_EXPORT"],
    },
    {
      label: "Pass Type Management",
      path: "/outpass/types",
      icon: SettingsOutlinedIcon,
      roles: ["ADMIN", "SUPER_ADMIN", "MANAGEMENT"],
      permission: "OUTPASS_PASS_TYPE_VIEW",
    },
    {
      label: "Checkpoints",
      path: "/outpass/checkpoints",
      icon: SettingsOutlinedIcon,
      roles: ["ADMIN", "SUPER_ADMIN"],
      permissionAnyOf: ["OUTPASS_CHECKPOINT_VIEW", "OUTPASS_CHECKPOINT_MANAGE"],
    },
    {
      label: "Audit Logs",
      path: "/outpass/audit",
      icon: HistoryOutlinedIcon,
      roles: ["ADMIN", "SUPER_ADMIN"],
      comingSoon: true,
    },
  ];
