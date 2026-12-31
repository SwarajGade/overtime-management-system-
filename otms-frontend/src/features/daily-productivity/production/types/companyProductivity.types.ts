export interface ProductivityTrendPoint {
  date: string;
  productivity: number;
}

export interface WorkTypePerformance {
  name: string;
  actual: number;
  target: number;
  productivity: number;
}

export interface KarigerPerformance {
  id: number;
  employeeCode: string;
  name: string;
  cellName: string;
  production: number;
  productivity: number;
}

export interface CompanyProductivityDashboardData {
  idleOverallTime: string;
  topProductivity: number;
  averageProductivity: number;
  targetAchievement: number;
  trend: ProductivityTrendPoint[];
  workTypes: WorkTypePerformance[];
  topKarigers: KarigerPerformance[];
}
