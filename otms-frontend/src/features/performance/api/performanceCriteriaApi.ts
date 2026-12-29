import { performanceRequest } from "./performanceHttp";
import type { PageResponse } from "../../../types/api.types";
import type { CreateCriterionRequest, CriterionStatusRequest, ManagedCriterion, PerformanceCriterion, UpdateCriterionRequest } from "../types/performanceCriteria.types";
export const performanceCriteriaApi = {
  list: (signal?: AbortSignal) => performanceRequest<PerformanceCriterion[]>({ method: "GET", url: "/criteria", signal }),
  manage: (search: string, active: boolean | null, page: number, size: number, signal?: AbortSignal) =>
    performanceRequest<PageResponse<ManagedCriterion>>({ method: "GET", url: "/criteria/manage", params: { search, active, page, size }, signal }),
  create: (data: CreateCriterionRequest) => performanceRequest<ManagedCriterion>({ method: "POST", url: "/criteria/manage", data }),
  update: (id: number, data: UpdateCriterionRequest) => performanceRequest<ManagedCriterion>({ method: "PUT", url: `/criteria/manage/${id}`, data }),
  status: (id: number, data: CriterionStatusRequest) => performanceRequest<ManagedCriterion>({ method: "PATCH", url: `/criteria/manage/${id}/status`, data }),
};
