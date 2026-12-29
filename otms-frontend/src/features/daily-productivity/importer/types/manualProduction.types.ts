export interface ManualProductionRequest {
  departmentId: number;
  productionDate: string;
  rows: Array<{
    mainKarigerId: number;
    quantities: Record<string, string>;
  }>;
}
