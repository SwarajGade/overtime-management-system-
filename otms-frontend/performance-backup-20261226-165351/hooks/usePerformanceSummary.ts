import { useMemo } from "react";
import type { PerformanceSummaryFilters } from "../types/performanceSummary.types";
import { buildSummary } from "../utils/performanceUtils";
import { usePerformancePreviewState } from "./usePerformanceMutations";

export function usePerformanceSummary(filters: PerformanceSummaryFilters) {
  const { records } = usePerformancePreviewState();
  return useMemo(() => buildSummary(records, filters), [records, filters]);
}
