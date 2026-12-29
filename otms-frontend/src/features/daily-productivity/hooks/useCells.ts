import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../../../services/apiClient";

import type {
  ApiResponse,
  PageResponse,
} from "../../../types/api.types";

interface Cell {
  id: number;
  code: string;
  name: string;
}

export function useCells() {
  return useQuery({
    queryKey: ["departments", "cells", "active"],

    queryFn: async ({ signal }) => {
      const cells: Cell[] = [];
      let page = 0;
      let totalPages = 1;

      do {
        const response = await apiClient.get<
          ApiResponse<PageResponse<Cell>>
        >("/departments", {
          signal,
          params: {
            cell: true,
            active: true,
            page,
            size: 100,
            sort: "name,asc",
          },
        });

        const result = response.data.data;

        cells.push(...result.content);

        totalPages = result.totalPages;
        page++;
      } while (page < totalPages);

      return cells;
    },

    staleTime: 5 * 60 * 1000,
  });
}