import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";

export const performanceOptions = [
  // {
  //   id: "costing",
  //   permission: "PERFORMANCE_COSTING",
  //   name: "Costing",
  //   description: "Review costing reports.",
  //   icon: PriceCheckOutlinedIcon,
  //   path: "/performance/costing"
  // },
  {
    id: "employee-performance",
    permission: "PERFORMANCE_EMPLOYEE",
    name: "Employee Performance",
    description: "Review employee performance reports.",
    icon: AssessmentOutlinedIcon,
    path: "/performance/employee"
  },
  {
    id: "employee-performance-import",
    name: "Import Employee Performance",
    description: "Upload and review employee performance Excel workbooks.",
    icon: UploadFileOutlinedIcon,
    path: "/performance/employee/import"
  },
  {
    id: "employee-evaluation",
    name: "Performance Evaluation Import",
    description: "Import scored criteria and view the employee performance report.",
    icon: FactCheckOutlinedIcon,
    path: "/performance/evaluations"
  }

  
];
