import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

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
  }

  
];
