
import type { SvgIconComponent } from "@mui/icons-material";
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
  comingSoon?: boolean;
  permission?: string;
  permissionAnyOf?: string[];
}


export const outpassNavigationItems:
  OutpassNavigationItem[] = [
    {
      label: "Applications",
      path: "/",
      icon: AppsOutlinedIcon,
    },
    {
      label: "Dashboard",
      path: "/outpass/dashboard",
      icon: DashboardOutlinedIcon,
      permission: "OUTPASS_REPORT_VIEW",
    },
    {
      label: "Create Outpass",
      path: "/outpass/create",
      icon: AddCircleOutlineIcon,
      permission: "OUTPASS_REQUEST_CREATE",
    },
    {
      label: "Outpass Requests",
      path: "/outpass/requests",
      icon: AssignmentOutlinedIcon,
      permission: "OUTPASS_REQUEST_VIEW",
    },
    {
      label: "Approvals",
      path: "/outpass/approvals",
      icon: FactCheckOutlinedIcon,
      permission: "OUTPASS_APPROVE",
    },
    {
      label: "Checking Centre",
      path: "/outpass/verification",
      icon: VerifiedOutlinedIcon,
      permission: "OUTPASS_VERIFY",
    },
    {
      label: "Gate Entry / Exit",
      path: "/outpass/gate",
      icon: QrCodeScannerOutlinedIcon,
      permission: "OUTPASS_GATE",
    },
    {
      label: "Currently Outside",
      path: "/outpass/outside",
      icon: PeopleOutlinedIcon,
      permission: "OUTPASS_REQUEST_VIEW",
    },
    {
      label: "Reports",
      path: "/outpass/reports",
      icon: AssessmentOutlinedIcon,
      permissionAnyOf: ["OUTPASS_REPORT_VIEW", "OUTPASS_REPORT_EXPORT"],
    },
    {
      label: "Pass Type Management",
      path: "/outpass/types",
      icon: SettingsOutlinedIcon,
      permission: "OUTPASS_PASS_TYPE_VIEW",
    },
    {
      label: "Checkpoints",
      path: "/outpass/checkpoints",
      icon: SettingsOutlinedIcon,
      permissionAnyOf: ["OUTPASS_CHECKPOINT_VIEW", "OUTPASS_CHECKPOINT_MANAGE"],
    },
    {
      label: "Audit Logs",
      path: "/outpass/audit",
      icon: HistoryOutlinedIcon,
      comingSoon: true,
    },
  ];
