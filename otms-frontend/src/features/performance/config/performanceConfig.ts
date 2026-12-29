  import PriceCheckOutlinedIcon from "@mui/icons-material/PriceCheckOutlined";
  import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";

  export const performanceOptions = [
    {
      id: "costing",
      permission: "PERFORMANCE_COSTING",
      name: "Costing",
      description: "Review costing reports.",
      icon: PriceCheckOutlinedIcon,
      path: "/performance/costing"
    },
    {
      id: "employee-performance",
      permission: "PERFORMANCE_EMPLOYEE",
      name: "Employee Performance",
      description: "Review employee performance reports.",
      icon: AssessmentOutlinedIcon,
      path: "/performance/employee"
    }

    
  ];
