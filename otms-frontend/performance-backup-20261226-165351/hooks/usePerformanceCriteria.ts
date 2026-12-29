import { usePerformancePreviewState } from "./usePerformanceMutations";

export function usePerformanceCriteria() {
  const { criteria } = usePerformancePreviewState();
  return [...criteria].sort((a, b) => a.displayOrder - b.displayOrder);
}
