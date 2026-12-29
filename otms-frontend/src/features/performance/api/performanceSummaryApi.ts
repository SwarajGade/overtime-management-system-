import { performanceRequest } from "./performanceHttp";
import type { PerformanceSummaryFilters, PerformanceSummaryResponse } from "../types/performanceSummary.types";
export const performanceSummaryApi = {
  get: (filters: PerformanceSummaryFilters, page: number, size: number, signal?: AbortSignal) =>
    performanceRequest<PerformanceSummaryResponse>({ method: "GET", url: "/summary", params: { ...filters, page, size }, signal }),
};
