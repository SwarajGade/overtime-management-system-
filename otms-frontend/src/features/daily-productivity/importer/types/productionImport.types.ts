export interface ProductionEntry {
  productionDate: string;
  departmentId: number;
  cell: string;
  mainKarigerId: number;
  employeeCode: string;
  fullName: string;
  workTypeId: number;
  workName: string;
  quantity: number;
  target: number;
}

export interface ProductionPreview {
  batchReference: string;
  fileHash: string;
  fileName: string;
  totalRows: number;
  totalEntries: number;
  issueCount: number;
  duplicateFile: boolean;
  entries: ProductionEntry[];
  issues: { row: number; message: string }[];
}

export interface ProductionReceipt {
  id: number;
  batchReference: string;
  totalRows: number;
  totalEntries: number;
  alreadyImported: boolean;
}

export interface ProductionHistory {
  id: number;
  batchReference: string;
  fileName: string;
  importedBy: number;
  importedAt: string;
  totalRows: number;
  totalEntries: number;
}
