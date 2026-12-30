import { apiClient } from "../../../services/apiClient";
import type { ApiResponse } from "../../../types/api.types";

export interface PerformanceImportRow {
  sourceRow: number;
  serialNumber: string;
  employeeCode: string;
  employeeName: string;
  cell: string;
  fiscalYear: number;
  period: string;
  workingDays: number | null;
  production: number;
  dayAverage: number | null;
  efficiency: number | null;
  grade: string;
  gradeLabel: string;
  costPerGram: number | null;
  cash: number | null;
  absenteeism: number | null;
  absenteeismGrade: string;
}

export interface PerformanceImportPreview {
  fileHash: string;
  rowCount: number;
  alreadyImported: boolean;
  rows: PerformanceImportRow[];
  issues: string[];
}

export interface PerformanceImportReceipt {
  batchId: number;
  rowCount: number;
  alreadyImported: boolean;
}

export interface PerformanceImportHistory {
  id: number;
  fileName: string;
  fileHash: string;
  rowCount: number;
}

export interface EmployeePerformanceRecord {
  id: number;
  year: number;
  period: string;
  workingDays: number | null;
  production: number | null;
  dayAverage: number | null;
  efficiency: number | null;
  grade: string | null;
  gradeLabel: string | null;
  costPerGram: number | null;
  cash: number | null;
  absenteeism: number | null;
  absenteeismGrade: string | null;
}

export const employeePerformanceApi = {
  getByEmployee: async (
    employeeId: number,
    signal?: AbortSignal,
  ): Promise<EmployeePerformanceRecord[]> => {
    const response = await apiClient.get<
      ApiResponse<EmployeePerformanceRecord[]>
    >(`/employee-performance/employee/${employeeId}`, {
      signal,
    });

    return response.data.data ?? [];
  },
};
const base = "/performance/employee-import";

export const employeePerformanceImportApi = {
  async preview(file: File): Promise<PerformanceImportPreview> {
    const body = new FormData();
    body.append("file", file);
    return (await apiClient.post<ApiResponse<PerformanceImportPreview>>(`${base}/preview`, body)).data.data;
  },
  async confirm(file: File, fileHash: string): Promise<PerformanceImportReceipt> {
    const body = new FormData();
    body.append("file", file);
    body.append("fileHash", fileHash);
    return (await apiClient.post<ApiResponse<PerformanceImportReceipt>>(`${base}/confirm`, body)).data.data;
  },
  async history(signal?: AbortSignal): Promise<PerformanceImportHistory[]> {
    return (await apiClient.get<ApiResponse<PerformanceImportHistory[]>>(`${base}/history`, { signal })).data.data;
  },
  async template(): Promise<Blob> {
    return (await apiClient.get<Blob>(`${base}/template`, { responseType: "blob" })).data;
  },

};
