import { apiClient } from "../../../../services/apiClient";
import type { ManualProductionRequest } from "../types/manualProduction.types";

export async function prepareManualWorkbook(request: ManualProductionRequest): Promise<File> {
  const response = await apiClient.post<Blob>(
    "/daily-productivity/import/manual-workbook", request, { responseType: "blob" },
  );
  const blob = response.data;
  return new File([blob], `manual-production-${request.productionDate}.xlsx`, {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
