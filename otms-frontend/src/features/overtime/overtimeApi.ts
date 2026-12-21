import { apiClient } from "../../services/apiClient";
import type { ApiResponse, PageResponse } from "../../types/api.types";

export const statuses = {
  DRAFT: "Draft",
  PENDING_PRODUCTION_APPROVAL: "Pending production approval",
  PRODUCTION_REJECTED: "Rejected by production",
  PENDING_GENERAL_MANAGER_APPROVAL: "Pending general manager approval",
  GENERAL_MANAGER_REJECTED: "Rejected by general manager",
  PENDING_MANAGEMENT_APPROVAL: "Pending final approval",
  MANAGEMENT_REJECTED: "Rejected by management",
  APPROVED: "Approved",
};

export interface OvertimeItem {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  otStartAt: string;
  otEndAt: string;
  otMinutes: number;
  reason: string | null;
}

export interface OvertimeRequest {
  id: number;
  supervisorName: string;
  departmentId: number;
  departmentName: string;
  workDate: string;
  backdateReason: string | null;
  status: keyof typeof statuses;
  totalEmployees: number;
  totalOvertimeMinutes: number;
  employees: OvertimeItem[];
}

export interface AssignedEmployee {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentId: number;
  departmentName: string;
  designation: string;
  shiftEndTime: string;
  overtimeGraceMinutes: number;
  active: boolean;
}

export async function readApi<T>(path: string, signal: AbortSignal, params?: Record<string, unknown>) {
  return (await apiClient.get<ApiResponse<T>>(path, { signal, params })).data.data;
}

export async function readPages<T>(path: string, signal: AbortSignal, params: Record<string, unknown>) {
  const results: T[] = [];
  for (let page = 0; ; page += 1) {
    const result = await readApi<PageResponse<T>>(path, signal, { ...params, page, size: 100, sort: "id,asc" });
    results.push(...result.content);
    if (result.last) return results;
  }
}
