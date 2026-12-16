
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import ExitToAppOutlinedIcon from "@mui/icons-material/ExitToAppOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import ArchitectureOutlinedIcon from "@mui/icons-material/ArchitectureOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import TodayOutlinedIcon from "@mui/icons-material/TodayOutlined";
import PrecisionManufacturingOutlinedIcon from "@mui/icons-material/PrecisionManufacturingOutlined";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";

import type { RoleType } from "../../../types/common.types";
import type { ApplicationConfig } from "../types/Application.types";

const allRoles: RoleType[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "SUPERVISOR",
  "PRODUCTION_MANAGER",
  "GENERAL_MANAGER",
  "MANAGEMENT",
];

export const applications: ApplicationConfig[] = [
  {
    name: "OTMS",
    description: "Manage overtime requests, approvals and reports.",
    icon: AccessTimeOutlinedIcon,
    path: "/dashboard",
    roles: allRoles,
    color: "#2563EB",
    backgroundColor: "#DBEAFE",
  },
  {
    name: "osTicket",
    description: "Manage support requests and service tickets.",
    icon: ConfirmationNumberIcon,
    path: "/osticket",
    roles: allRoles,
    color: "#7C3AED",
    backgroundColor: "#EDE9FE",
  },
  {
    name: "Out Pass",
    description: "Manage employee out passes and approvals.",
    icon: ExitToAppOutlinedIcon,
    path: "/outpass/dashboard",
    roles: allRoles,
    color: "#059669",
    backgroundColor: "#D1FAE5",
  },
  {
    name: "Performance Reports", // costing and employee performance reports
    description: "Monitor employee and department performance.",
    icon: AssessmentOutlinedIcon,
    path: "/osticket",  //"/performance",
    roles: allRoles,
    color: "#EA580C",
    backgroundColor: "#FFEDD5",
  },
  {
    name: "Order",
    description: "Manage and track production orders.",
    icon: ShoppingCartOutlinedIcon,
    roles: allRoles,
    color: "#0891B2",
    backgroundColor: "#CFFAFE",
  },
  {
    name: "CAD/CAM",
    description: "Manage design and manufacturing workflows.",
    icon: ArchitectureOutlinedIcon,
    roles: allRoles,
    color: "#4F46E5",
    backgroundColor: "#E0E7FF",
  },
  {
    name: "Stone Tickets",
    description: "Manage stone-related requests and tickets.",
    icon: ConfirmationNumberOutlinedIcon,
    roles: allRoles,
    color: "#DB2777",
    backgroundColor: "#FCE7F3",
  },
  {
    name: "Daily Productivity",
    description: "Track daily production and workforce productivity.",
    icon: TodayOutlinedIcon,
    roles: allRoles,
    color: "#0D9488",
    backgroundColor: "#CCFBF1",
  },
  {
    name: "PPC",
    description: "Production planning and control.",
    icon: PrecisionManufacturingOutlinedIcon,
    roles: allRoles,
    color: "#475569",
    backgroundColor: "#E2E8F0",
  },
  {
    name: "Metal Outstanding",
    description: "Manage and track metal inventory and outstanding orders.",
    icon: PrecisionManufacturingOutlinedIcon,
    roles: allRoles,
    color: "#475569",
    backgroundColor: "#E2E8F0",
  },
  {
    name: "Audit trail",
    description: "Manage and track audit logs and activities.",
    icon: PrecisionManufacturingOutlinedIcon,
    roles: allRoles,
    color: "#475569",
    backgroundColor: "#E2E8F0",

  }
];
