import { apiClient } from "../../../../services/apiClient";
import type { ApiResponse } from "../../../../types/api.types";
import type { ProductionPreview, ProductionReceipt, ProductionHistory } from "../types/productionImport.types";

const base = "/daily-productivity/import";
export const productionImportApi = {
  async preview(file: File): Promise<ProductionPreview> {
    const body = new FormData();
    body.append("file", file);
    const response = await apiClient.post<ApiResponse<ProductionPreview>>(
      `${base}/preview`, body,
    );
    return response.data.data;
  },
  async confirm(file: File, preview: ProductionPreview, allowDuplicateFile: boolean): Promise<ProductionReceipt> {
    const body = new FormData();
    body.append("file", file);
    body.append("batchReference", preview.batchReference);
    body.append("fileHash", preview.fileHash);
    body.append("allowDuplicateFile", String(allowDuplicateFile));
    const response = await apiClient.post<ApiResponse<ProductionReceipt>>(
      `${base}/confirm`, body,
    );
    return response.data.data;
  },
  async history(signal?: AbortSignal): Promise<ProductionHistory[]> {
    return (await apiClient.get<ApiResponse<ProductionHistory[]>>(`${base}/history`, { signal })).data.data;
  },
  async template(): Promise<Blob> {
    return (await apiClient.get<Blob>(`${base}/template`, { responseType: "blob" })).data;
  },
};
