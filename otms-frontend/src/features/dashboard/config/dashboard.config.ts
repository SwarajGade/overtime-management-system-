import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";

import type { SvgIconComponent } from "@mui/icons-material";

import type {
  DashboardMetricKey,
} from "../types/dashboard.types";

interface MetricConfig {
  key: DashboardMetricKey;
  label: string;
  icon: SvgIconComponent;
  color: string;
  backgroundColor: string;
  unit?: string;
}

export const primaryMetrics: MetricConfig[] = [
  {
    key: "totalRequests",
    label: "Total requests",
    icon: AssignmentOutlinedIcon,
    color: "#2563EB",
    backgroundColor: "#DBEAFE",
  },
  {
    key: "draftRequests",
    label: "Draft requests",
    icon: DescriptionOutlinedIcon,
    color: "#64748B",
    backgroundColor: "#E2E8F0",
  },
  {
    key: "approvedRequests",
    label: "Approved requests",
    icon: CheckCircleOutlineIcon,
    color: "#059669",
    backgroundColor: "#D1FAE5",
  },
  {
    key: "approvedOvertimeMinutes",
    label: "Approved OT hours",
    icon: AccessTimeOutlinedIcon,
    color: "#7C3AED",
    backgroundColor: "#EDE9FE",
    unit: "hrs",
  },
];