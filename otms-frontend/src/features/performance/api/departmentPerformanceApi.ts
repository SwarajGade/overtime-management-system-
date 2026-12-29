import { performanceRequest } from "./performanceHttp";
import type { DepartmentPerformanceSummary, PerformanceSummaryFilters } from "../types/performanceSummary.types";
export const departmentPerformanceApi = {
  list: (filters: PerformanceSummaryFilters, signal?: AbortSignal) =>
    performanceRequest<DepartmentPerformanceSummary[]>({ method: "GET", url: "/departments", params: filters, signal }),
};
