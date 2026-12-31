export interface DashboardKpi {
  label: string;
  value: string;
  change: string;
  trend: "up" | "down";
  accent: string;
  icon: "time" | "top" | "average" | "target";
}

export interface DashboardEmployee {
  id: number;
  name: string;
  employeeCode: string;
  productivity: number;
  production: number;
  color: string;
  photoUrl?: string;
}

export interface ProductivityTrendPoint {
  date: string;
  productivity: number;
}

export interface WorkTypeShare {
  name: string;
  quantity: number;
  percentage: number;
  color: string;
}

export interface DashboardInsight {
  message: string;
  type: "success" | "info" | "warning";
}
