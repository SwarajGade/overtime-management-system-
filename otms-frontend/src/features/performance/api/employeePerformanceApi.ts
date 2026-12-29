import { performanceRequest } from "./performanceHttp";
import type { PageResponse } from "../../../types/api.types";
import type { EmployeePerformanceSummary, PerformanceSummaryFilters } from "../types/performanceSummary.types";
import type { CreateEvaluationRequest, DecisionRequest, DecisionResponse, EmployeePerformanceRecord, Evaluation, PendingEvaluation, PerformanceEmployee, UpdateEvaluationRequest } from "../types/employeePerformance.types";
export const employeePerformanceApi = {
  list: (filters: PerformanceSummaryFilters, search: string, status: string, page: number, size: number, signal?: AbortSignal) =>
    performanceRequest<PageResponse<EmployeePerformanceSummary>>({ method: "GET", url: "/employees", params: { ...filters, search, status, page, size }, signal }),
  report: (id: number, signal?: AbortSignal) => performanceRequest<EmployeePerformanceRecord>({ method: "GET", url: `/employees/${id}/report`, signal }),
  evaluation: (id: number, signal?: AbortSignal) => performanceRequest<Evaluation>({ method: "GET", url: `/evaluations/${id}`, signal }),
  candidates: (search: string, departmentId: number | null, page: number, size: number, signal?: AbortSignal) =>
    performanceRequest<PageResponse<PerformanceEmployee>>({ method: "GET", url: "/evaluations/candidates", params: { search, departmentId, page, size }, signal }),
  create: (data: CreateEvaluationRequest) => performanceRequest<Evaluation>({ method: "POST", url: "/evaluations", data }),
  update: (id: number, data: UpdateEvaluationRequest) => performanceRequest<Evaluation>({ method: "PUT", url: `/evaluations/${id}`, data }),
  submit: (id: number, expectedRevision: number) => performanceRequest<Evaluation>({ method: "POST", url: `/evaluations/${id}/submit`, data: { expectedRevision } }),
  pending: (filters: PerformanceSummaryFilters, search: string, page: number, size: number, signal?: AbortSignal) =>
    performanceRequest<PageResponse<PendingEvaluation>>({ method: "GET", url: "/approvals/pending", params: { ...filters, search, page, size }, signal }),
  decide: (id: number, action: "approve" | "reject" | "reopen", data: DecisionRequest) =>
    performanceRequest<DecisionResponse>({ method: "POST", url: `/approvals/${id}/${action}`, data }),
};
