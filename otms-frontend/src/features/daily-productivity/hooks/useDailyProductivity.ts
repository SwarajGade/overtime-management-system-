import { useQuery } from "@tanstack/react-query";

import {
  dailyProductivityApi,
} from "../api/dailyProductivityApi";

export function useDailyProductivity(
  departmentId: number | null,
  fromDate: string,
  toDate: string,
) {
  return useQuery({
    queryKey: [
      "daily-productivity",
      "workforce",
      departmentId,
      fromDate,
      toDate,
    ],

    queryFn: ({ signal }) => {
      if (departmentId === null) {
        throw new Error("Select a cell");
      }

      return dailyProductivityApi.getWorkforceSummary(
        departmentId,
        fromDate,
        toDate,
        signal,
      );
    },

    enabled:
      departmentId !== null &&
      Boolean(fromDate) &&
      Boolean(toDate) &&
      fromDate <= toDate,

    staleTime: 30 * 1000,
  });
}