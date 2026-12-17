import { apiClient } from "../../../services/apiClient";
import type { EnterpriseApplication } from "../../auth/types/access.types";

export interface ApplicationUpdate {
  name: string;
  description: string | null;
  iconIdentifier: string | null;
  internalRoute: string | null;
  externalUrl: string | null;
  displayOrder: number;
  availability: EnterpriseApplication["availability"];
  active: boolean;
  showUpcomingToAll: boolean;
  requiredPermissions: string[];
  version: number;
}

export const applicationApi = {
  async list(signal?: AbortSignal) {
    return (await apiClient.get<EnterpriseApplication[]>("/applications", { signal })).data;
  },
  async create(request: { code: string; name: string; description: string | null; iconIdentifier: string | null; displayOrder: number }) {
    return (await apiClient.post<EnterpriseApplication>("/applications", request)).data;
  },
  async update(id: number, request: ApplicationUpdate) {
    return (await apiClient.put<EnterpriseApplication>(`/applications/${id}`, request)).data;
  },
};
