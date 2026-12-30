import { apiClient } from "../../../services/apiClient";
import type { ApiResponse } from "../../../types/api.types";

export interface EvaluationScore {
  criterion: string;
  norm: string;
  achieved: string;
  marks: number;
  scored: number;
}

export interface EvaluationSummary {
  id: number;
  employeeCode: string;
  employeeName: string;
  year: number;
  month: number;
  quarter: string | null;
  rank: number | null;
  cell: string | null;
  designation: string | null;
  remarks: string | null;
  totalMarks: number;
  totalScored: number;
  percentage: number;
}

export interface EvaluationReport {
  summary: EvaluationSummary;
  scores: EvaluationScore[];
}

export interface EvaluationPreview {
  fileHash: string;
  fileName: string;
  evaluation: {
    employeeCode: string;
    year: number;
    month: number;
    quarter: string;
    rank: number | null;
    remarks: string;
    scores: EvaluationScore[];
    totalMarks: number;
    totalScored: number;
    percentage: number;
  };
  employeeName: string;
  designation: string;
  cell: string;
  issues: string[];
  existingId: number | null;
}

export interface EvaluationReceipt {
  reportId: number;
  alreadyImported: boolean;
}

const base = "/performance/evaluations";

export const employeeEvaluationApi = {
  async template(): Promise<Blob> {
    return (await apiClient.get<Blob>(`${base}/template`, { responseType: "blob" })).data;
  },
  async preview(file: File): Promise<EvaluationPreview> {
    const form = new FormData();
    form.append("file",file);
    return (await apiClient.post<ApiResponse<EvaluationPreview>>(`${base}/preview`,form)).data.data;
  },
  async confirm(file: File,hash: string): Promise<EvaluationReceipt> {
    const form = new FormData();
    form.append("file",file);
    form.append("fileHash",hash);
    return (await apiClient.post<ApiResponse<EvaluationReceipt>>(`${base}/confirm`,form)).data.data;
  },
  async recent(signal?: AbortSignal): Promise<EvaluationSummary[]> {
    return (await apiClient.get<ApiResponse<EvaluationSummary[]>>(base,{ signal })).data.data;
  },
  async report(id: number,signal?: AbortSignal): Promise<EvaluationReport> {
    return (await apiClient.get<ApiResponse<EvaluationReport>>(`${base}/${id}`,{ signal })).data.data;
  },
};
