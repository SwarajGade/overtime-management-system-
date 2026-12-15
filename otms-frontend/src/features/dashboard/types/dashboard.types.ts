

export interface DashboardSummary {
  totalRequests: number;
  draftRequests: number;

  pendingProductionRequests: number;
  pendingGeneralManagerRequests: number;
  pendingManagementRequests: number;

  approvedRequests: number;

  productionRejectedRequests: number;
  generalManagerRejectedRequests: number;
  managementRejectedRequests: number;

  approvedEmployeeCount: number;
  approvedOvertimeMinutes: number;
  pendingOvertimeMinutes: number;
}

export type DashboardMetricKey = keyof DashboardSummary;