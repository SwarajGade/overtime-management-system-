import type { SvgIconComponent } from
  "@mui/icons-material";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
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
}


const ALL_ROLES: RoleType[] = [
  "ADMIN",
  "SUPERVISOR",
  "PRODUCTION_MANAGER",
  "GENERAL_MANAGER",
  "MANAGEMENT",
];

export const navigationItems: NavigationItem[] = [
  {
    label: "Applications",
    path: "/",
    icon: AppsOutlinedIcon,
    roles: ALL_ROLES,
  },
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: DashboardOutlinedIcon,
    roles: ALL_ROLES,
  },
  {
    label: "Users",
    path: "/users",
    icon: PeopleOutlineIcon,
    roles: ["ADMIN"],
    section: "master",
  },
  {
    label: "Departments",
    path: "/departments",
    icon: BusinessOutlinedIcon,
    roles: ["ADMIN"],
    section: "master",
  },
  {
    label: "Employees",
    path: "/employees",
    icon: BadgeOutlinedIcon,
    roles: ["ADMIN", "MANAGEMENT"],
    section: "master",
  },
  {
    label: "Assignments",
    path: "/assignments",
    icon: AccountTreeOutlinedIcon,
    roles: ["ADMIN"],
    section: "master",
  },
  {
    label: "My Employees",
    path: "/my-employees",
    icon: PeopleOutlineIcon,
    roles: ["SUPERVISOR"],
    section: "master",
  },
  {
    label: "Create Overtime",
    path: "/overtime/create",
    icon: AddCircleOutlineIcon,
    roles: ["ADMIN", "SUPERVISOR"],
    section: "overtime",
  },
  {
    label: "OT Requests",
    path: "/overtime/requests",
    icon: AssignmentOutlinedIcon,
    roles: ["SUPERVISOR"],
    section: "overtime",
  },
  {
    label: "OT Requests",
    path: "/overtime/requests",
    icon: AssignmentOutlinedIcon,
    roles: ["ADMIN"],
    section: "overtime",
  },
  {
    label: "Production Approvals",
    path: "/approvals/production",
    icon: FactCheckOutlinedIcon,
    roles: ["ADMIN", "PRODUCTION_MANAGER"],
    section: "overtime",
  },
  {
    label: "General Manager Approvals",
    path: "/approvals/general-manager",
    icon: VerifiedOutlinedIcon,
    roles: ["ADMIN", "GENERAL_MANAGER"],
    section: "overtime",
  },
  {
    label: "Final Approvals",
    path: "/approvals/management",
    icon: VerifiedOutlinedIcon,
    roles: ["ADMIN", "MANAGEMENT"],
    section: "overtime",
  },
  {
  label: "OT Verification",
  path: "/approvals/verification",
  icon: VerifiedOutlinedIcon,
  roles: ["ADMIN", "MANAGEMENT"],
  section: "overtime",
  comingSoon: true,
  },
  {
    label: "Reports",
    path: "/reports",
    icon: AssessmentOutlinedIcon,
    roles: ALL_ROLES,
  },
];
