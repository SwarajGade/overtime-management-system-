import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import BarChartOutlinedIcon from "@mui/icons-material/BarChartOutlined";
import PriceCheckOutlinedIcon from "@mui/icons-material/PriceCheckOutlined";

export const performanceOptions = [
  {
    id: "production",
    permission: "PERFORMANCE_PRODUCTION_VIEW",
    name: "Production Performance",
    description: "Cell owners, Karigar groups, production inputs and costing.",
    icon: BarChartOutlinedIcon,
    path: "/performance/production",
  },
  {
    id: "summary",
    permission: "PERFORMANCE_SUMMARY_VIEW",
    name: "Performance Summary",
    description: "View overall employee and department performance.",
    icon: BarChartOutlinedIcon,
    path: "/performance/summary",
  },
  {
    id: "employee-performance",
    permission: "PERFORMANCE_EMPLOYEE",
    name: "Employee Performance",
    description: "Create and review employee performance evaluations.",
    icon: AssessmentOutlinedIcon,
    path: "/performance/employee",
  },
  {
    id: "costing",
    permission: "PERFORMANCE_COSTING",
    name: "Costing",
    description: "Review costing reports.",
    icon: PriceCheckOutlinedIcon,
    path: "/performance/costing",
  },
];
