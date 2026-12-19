import { apiClient } from "../../../services/apiClient";
import type { Permission, UpdatePermissionRequest, CreatePermissionRequest } from "../types/permission.types";

export const permissionApi = {
  async create(request: CreatePermissionRequest): Promise<Permission> {
    const { data } = await apiClient.post<Permission>("/permissions", request);
    return data;
  },
  async list(signal?: AbortSignal): Promise<Permission[]> {
    const { data } = await apiClient.get<Permission[]>("/permissions", { signal });
    return data;
  },
  async update(id: number, request: UpdatePermissionRequest): Promise<Permission> {
    const { data } = await apiClient.put<Permission>(`/permissions/${id}`, request);
    return data;
  },
  async updateStatus(id: number, active: boolean, version: number): Promise<Permission> {
    const { data } = await apiClient.patch<Permission>(`/permissions/${id}/status`, { active, version });
    return data;
  },
};
