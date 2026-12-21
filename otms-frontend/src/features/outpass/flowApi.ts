import { apiClient } from "../../services/apiClient";

interface Result<T> { data: T }
export interface OutpassEmployee { id: number; employeeCode: string; fullName: string; departmentName: string }
export interface OutpassEvent { eventType: string; actorName: string; eventAt: string; remarks: string | null; checkpointName: string | null }
export interface OutpassCheckpoint { id: number; code: string; name: string; checkpointType: string; active: boolean; version: number }
export interface OutpassRequest {
  id: number;
  passNumber: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  passTypeName: string;
  movementType: string;
  colorCode: string;
  allowedMinutes: number | null;
  approvalRequired: boolean;
  verificationRequired: boolean;
  returnRequired: boolean;
  reason: string | null;
  status: string;
  issuedAt: string;
  approvedAt: string | null;
  checkedAt: string | null;
  outAt: string | null;
  inAt: string | null;
  expectedReturnAt: string | null;
  actualMinutes: number | null;
  overdueMinutes: number | null;
  events?: OutpassEvent[];
  designation?: string | null;
  issuedByName: string;
  issuedByDesignation?: string | null;
}

export interface OutpassDashboard {
  todayIssued: number;
  pendingApproval: number;
  ready: number;
  outside: number;
  completed: number;
  overdue: number;
}
export type GateScanAction = "OUT" | "IN";

export interface GateScanRequest {
  passNumber: string;
  action: GateScanAction;
  checkpointId: number;
  stampVerified?: boolean;
}

export const flowApi = {
  async employees(search = "") {
    return (await apiClient.get<Result<OutpassEmployee[]>>("/outpass/employees", { params: { search } })).data.data;
  },
  async requests(status?: string, page = 0, fromDate?: string, toDate?: string, employeeCode?: string) {
    return (await apiClient.get<Result<OutpassRequest[]>>("/outpass/requests", { params: { status, page, fromDate, toDate, employeeCode } })).data.data;
  },
  async report(page = 0, fromDate?: string, toDate?: string, employeeCode?: string) {
    return (await apiClient.get<Result<OutpassRequest[]>>("/outpass/reports", { params: { page, fromDate, toDate, employeeCode } })).data.data;
  },
  async request(id: number) {
    return (await apiClient.get<Result<OutpassRequest>>(`/outpass/requests/${id}`)).data.data;
  },
  async qr(id: number, signal?: AbortSignal,): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      `/outpass/requests/${id}/qr`, { responseType: "blob", signal, },);
    return response.data;
  },
  async lookup(passNumber: string) {
    return (await apiClient.get<Result<OutpassRequest>>("/outpass/lookup", { params: { passNumber } })).data.data;
  },
  async issue(body: { employeeId: number; passTypeId: number; allowedMinutes: number | null; reason: string }) {
    return (await apiClient.post<Result<OutpassRequest>>("/outpass/requests", body)).data.data;
  },
  async act(id: number, action: "approve" | "reject" | "verify" | "verify-reject" | "out" | "in" | "cancel", remarks: string, checkpointId?: number) {
    return (await apiClient.post<Result<OutpassRequest>>(`/outpass/requests/${id}/${action}`, { remarks, checkpointId })).data.data;
  },
  async checkpoints() {
    return (await apiClient.get<Result<OutpassCheckpoint[]>>("/outpass/checkpoints")).data.data;
  },
  async createCheckpoint(body: { code: string; name: string; checkpointType: string }) {
    return (await apiClient.post<Result<OutpassCheckpoint>>("/outpass/checkpoints", body)).data.data;
  },
  async updateCheckpoint(id: number, body: { code: string; name: string; checkpointType: string; version: number }) {
    return (await apiClient.put<Result<OutpassCheckpoint>>(`/outpass/checkpoints/${id}`, body)).data.data;
  },
  async checkpointStatus(id: number, active: boolean, version: number) {
    return (await apiClient.patch<Result<OutpassCheckpoint>>(`/outpass/checkpoints/${id}/status`, { active, version })).data.data;
  },
  async export(fromDate: string, toDate: string, employeeCode: string) {
    return (await apiClient.get<Blob>("/outpass/reports/export", { params: { fromDate, toDate, employeeCode }, responseType: "blob" })).data;
  },
  async dashboard() {
    return (await apiClient.get<Result<OutpassDashboard>>("/outpass/dashboard")).data.data;
  },
  async scanGate(request: GateScanRequest,): Promise<OutpassRequest> {
    const response = await apiClient.post<Result<OutpassRequest>>("/outpass/gate/scan", request,);
    return response.data.data;
  },
};
