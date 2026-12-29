export interface ProductionRankRow {
  rank: number;
  mainKarigerId: number;
  employeeCode: string;
  fullName: string;
  quantity: number;
}
export interface ProductivityRanking {
  departmentId: number;
  fromDate: string;
  toDate: string;
  workTypeId: number | null;
  workName: string;
  rows: ProductionRankRow[];
}
