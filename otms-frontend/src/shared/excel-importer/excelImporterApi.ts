import { apiClient } from "../../services/apiClient";
import type { ApiResponse } from "../../types/api.types";
import type { ExcelPreviewOptions, ExcelPreviewResponse } from "./excelImporter.types";

export async function previewExcel(
  file: File,
  options: ExcelPreviewOptions,
  signal?: AbortSignal,
): Promise<ExcelPreviewResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("sheetIndex", String(options.sheetIndex));
  formData.append("headerRow", String(options.headerRow));
  formData.append("page", String(options.page));
  options.requiredColumns?.forEach((column) => {
    formData.append("requiredColumns", column);
  });

  const response = await apiClient.post<ApiResponse<ExcelPreviewResponse>>(
    "/excel-import/preview",
    formData,
    { signal },
  );
  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || "Unable to generate preview.");
  }
  return response.data.data;
}
