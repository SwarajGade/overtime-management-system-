import type { ComponentType } from "react";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import ExitToAppOutlinedIcon from "@mui/icons-material/ExitToAppOutlined";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import ArchitectureOutlinedIcon from "@mui/icons-material/ArchitectureOutlined";
import TodayOutlinedIcon from "@mui/icons-material/TodayOutlined";
import PrecisionManufacturingOutlinedIcon from "@mui/icons-material/PrecisionManufacturingOutlined";
import DiamondOutlinedIcon from "@mui/icons-material/DiamondOutlined";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import DirectionsCarOutlinedIcon from "@mui/icons-material/DirectionsCarOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import GoldBarsIcon from "../../../components/common/icons/GoldBarsIcon";

export type ApplicationIcon = ComponentType<SvgIconProps>;import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";


interface ApplicationVisual {
  icon: ApplicationIcon;
  color: string;
  backgroundColor: string;
  exclusiveLabel?: string;
}

export const applicationVisuals: Record<string, ApplicationVisual> = {
  EMPLOYEE_MANAGEMENT: { icon: PeopleOutlinedIcon, color: "#2563EB", backgroundColor: "#DBEAFE" },
  OVERTIME_MANAGEMENT: { icon: AccessTimeOutlinedIcon, color: "#2563EB", backgroundColor: "#DBEAFE" },
  OUTPASS_MANAGEMENT: { icon: ExitToAppOutlinedIcon, color: "#059669", backgroundColor: "#D1FAE5" },
  OSTICKET: { icon: ConfirmationNumberIcon, color: "#7C3AED", backgroundColor: "#EDE9FE" },
  PERFORMANCE_REPORTS: { icon: AssessmentOutlinedIcon, color: "#EA580C", backgroundColor: "#FFEDD5" },
  ORDER: { icon: ShoppingCartOutlinedIcon, color: "#0891B2", backgroundColor: "#CFFAFE" },
  CAD_CAM: { icon: ArchitectureOutlinedIcon, color: "#4F46E5", backgroundColor: "#E0E7FF" },
  STONE_TICKETS: { icon: DiamondOutlinedIcon, color: "#DB2777", backgroundColor: "#FCE7F3" },
  DAILY_PRODUCTIVITY: { icon: InsightsOutlinedIcon, color: "#0D9488", backgroundColor: "#CCFBF1" },
  PPC: { icon: AccountTreeOutlinedIcon, color: "#7C3AED", backgroundColor: "#EDE9FE" },
  METAL_OUTSTANDING: { icon: GoldBarsIcon, color: "#B45309", backgroundColor: "#FEF3C7" },
  AUDIT_TRAIL: { icon: HistoryOutlinedIcon, color: "#475569", backgroundColor: "#E2E8F0" , exclusiveLabel: "Management Exclusive",},
  MALABAR: { icon: StorefrontOutlinedIcon, color: "#0891B2", backgroundColor: "#CFFAFE" },
  AUDIT_MANAGEMENT: { icon: FactCheckOutlinedIcon, color: "#475569", backgroundColor: "#E2E8F0" },
  VEHICLE_MANAGEMENT: { icon: DirectionsCarOutlinedIcon, color: "#2563EB", backgroundColor: "#DBEAFE" },
  STOCK_MANAGEMENT: { icon: Inventory2OutlinedIcon, color: "#B45309", backgroundColor: "#FEF3C7" },
  WST_VERIFICATION: { icon: VerifiedOutlinedIcon, color: "#059669", backgroundColor: "#D1FAE5" },
};

export const applicationIcons: Record<string, ApplicationIcon> = {
  people: PeopleOutlinedIcon,
  schedule: AccessTimeOutlinedIcon,
  exit: ExitToAppOutlinedIcon,
  ticket: ConfirmationNumberIcon,
  assessment: AssessmentOutlinedIcon,
  shopping_cart: ShoppingCartOutlinedIcon,
  architecture: ArchitectureOutlinedIcon,
  diamond: DiamondOutlinedIcon,
  insights: InsightsOutlinedIcon,
  planning: AccountTreeOutlinedIcon,
  inventory: Inventory2OutlinedIcon,
  stock: Inventory2OutlinedIcon,
  history: HistoryOutlinedIcon,
  storefront: StorefrontOutlinedIcon,
  apps: StorefrontOutlinedIcon,
  audit: FactCheckOutlinedIcon,
  vehicle: DirectionsCarOutlinedIcon,
  verify: VerifiedOutlinedIcon,
  manufacturing: PrecisionManufacturingOutlinedIcon,
  today: TodayOutlinedIcon,
  gold_bars: GoldBarsIcon,
};

export const applicationIconOptions = Object.keys(applicationIcons);
