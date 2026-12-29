import { apiClient } from "../../../../services/apiClient";
import type { ApiResponse } from "../../../../types/api.types";
import type { ProductivityRanking } from "../types/productivityRanking.types";

export async function getProductivityRanking(
  departmentId: number, fromDate: string, toDate: string,
  workTypeId: number | null, signal?: AbortSignal,
): Promise<ProductivityRanking> {
  const response = await apiClient.get<ApiResponse<ProductivityRanking>>("/daily-productivity/rankings", {
    params: { departmentId, fromDate, toDate, workTypeId: workTypeId ?? undefined },
    signal,
  });
  return response.data.data;
}
