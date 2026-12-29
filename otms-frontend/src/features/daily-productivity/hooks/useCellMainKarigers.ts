import { useQuery } from "@tanstack/react-query";

import {
  dailyProductivityApi,
} from "../api/dailyProductivityApi";

export function useCellMainKarigers(
  departmentId: number | null,
) {
  return useQuery({
    queryKey: [
      "daily-productivity",
      "main-karigers",
      departmentId,
    ],

    queryFn: ({ signal }) => {
      if (departmentId === null) {
        throw new Error("Select a cell");
      }

      return dailyProductivityApi.getMainKarigers(
        departmentId,
        signal,
      );
    },

    enabled: departmentId !== null,

    staleTime: 60 * 1000,
  });
}