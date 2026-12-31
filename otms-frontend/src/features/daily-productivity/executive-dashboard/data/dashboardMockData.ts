import type { DashboardEmployee, DashboardInsight, DashboardKpi, ProductivityTrendPoint, WorkTypeShare } from "../types/executiveDashboard.types";

export const dashboardKpis: DashboardKpi[] = [
  { label: "Idle Overall Time", value: "14h 20m", change: "2.4%", trend: "down", accent: "#36b8ff", icon: "time" },
  { label: "Top Productivity", value: "98.5%", change: "2.1%", trend: "up", accent: "#28dc78", icon: "top" },
  { label: "Avg Productivity", value: "72.3%", change: "1.7%", trend: "up", accent: "#c34dff", icon: "average" },
  { label: "Target Achievement", value: "95%", change: "3%", trend: "up", accent: "#ffad24", icon: "target" },
];

export const dashboardEmployees: DashboardEmployee[] = [
  { id: 1, name: "Ashok Chary", employeeCode: "KAR-021", productivity: 98.5, production: 1240, color: "#ffc52e" },
  { id: 2, name: "Santu Maity", employeeCode: "KAR-014", productivity: 92.4, production: 1160, color: "#35b9ff" },
  { id: 3, name: "Abdul Jabbar Ansary", employeeCode: "KAR-032", productivity: 88.1, production: 1095, color: "#43d96b" },
  { id: 4, name: "Alok Karati", employeeCode: "KAR-008", productivity: 81.5, production: 980, color: "#a34cf4" },
  { id: 5, name: "Aryen Khan", employeeCode: "KAR-019", productivity: 76, production: 910, color: "#27bde5" },
  { id: 6, name: "Ali Hossen Sekh", employeeCode: "KAR-027", productivity: 68.4, production: 820, color: "#65d66a" },
];

export const productivityTrend: ProductivityTrendPoint[] = [
  { date: "06-12", productivity: 68.2 }, { date: "07-12", productivity: 71.5 },
  { date: "08-12", productivity: 74.3 }, { date: "09-12", productivity: 76.1 },
  { date: "10-12", productivity: 80.5 }, { date: "11-12", productivity: 83.2 },
  { date: "12-12", productivity: 98.5 },
];

export const workTypeShares: WorkTypeShare[] = [
  { name: "Rangini", quantity: 358, percentage: 35.8, color: "#12b8f3" },
  { name: "Tzeira", quantity: 283, percentage: 28.3, color: "#43dc58" },
  { name: "Bandini", quantity: 222, percentage: 22.2, color: "#ff9f16" },
  { name: "Vilandi", quantity: 137, percentage: 13.7, color: "#a52be8" },
];

export const dashboardInsights: DashboardInsight[] = [
  { message: "Ashok Chary is leading with 98.5% productivity.", type: "success" },
  { message: "Overall productivity is 72.3%.", type: "success" },
  { message: "Target achieved at 95%.", type: "success" },
];
