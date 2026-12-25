import { apiClient } from "../../../../services/apiClient";
import type { ApiResponse, PageResponse } from "../../../../types/api.types";
import type {
  OvertimeCalculationResponse,
  OvertimeCalculationFilters,
  OvertimeCalculationSummaryFilters,
  OvertimeCalculationSummaryResponse,
  OvertimeCalculationJobFilters,
  OvertimeCalculationJobResponse,
  OvertimeCalculationBackfillRequest,
  OvertimeCalculationBackfillResponse,
  OvertimeRecalculationRequest,
} from "../types/overtimeCalculation.types";
// Assumes apiClient baseURL already includes /api/v1.
const BASE = "/overtime/calculations";
export const overtimeCalculationApi = {
  async list(params: OvertimeCalculationFilters, signal?: AbortSignal) {
    return (
      await apiClient.get<
        ApiResponse<PageResponse<OvertimeCalculationResponse>>
      >(BASE, { params, signal })
    ).data.data;
  },
  async summary(
    params: OvertimeCalculationSummaryFilters,
    signal?: AbortSignal,
  ) {
    return (
      await apiClient.get<ApiResponse<OvertimeCalculationSummaryResponse>>(
        `${BASE}/summary`,
        { params, signal },
      )
    ).data.data;
  },
  async details(id: number, signal?: AbortSignal) {
    return (
      await apiClient.get<ApiResponse<OvertimeCalculationResponse>>(
        `${BASE}/${id}`,
        { signal },
      )
    ).data.data;
  },
  async jobs(params: OvertimeCalculationJobFilters, signal?: AbortSignal) {
    return (
      await apiClient.get<
        ApiResponse<PageResponse<OvertimeCalculationJobResponse>>
      >(`${BASE}/jobs`, { params, signal })
    ).data.data;
  },
  async backfill(request: OvertimeCalculationBackfillRequest) {
    return (
      await apiClient.post<ApiResponse<OvertimeCalculationBackfillResponse>>(
        `${BASE}/backfill`,
        request,
      )
    ).data.data;
  },
  async recalculate(request: OvertimeRecalculationRequest) {
    return (
      await apiClient.post<ApiResponse<null>>(`${BASE}/recalculate`, request)
    ).data.data;
  },
  async retry(id: number) {
    return (await apiClient.post<ApiResponse<null>>(`${BASE}/jobs/${id}/retry`))
      .data.data;
  },
};
