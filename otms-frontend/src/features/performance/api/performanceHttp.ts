import { apiClient } from "../../../services/apiClient";
import type { ApiResponse } from "../../../types/api.types";
import type { AxiosRequestConfig } from "axios";
export async function performanceRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const result = await apiClient.request<ApiResponse<T>>({ ...config, url: "/performance" + config.url });
  if (!result.data.success) throw new Error(result.data.message || "Performance request failed.");
  return result.data.data;
}
