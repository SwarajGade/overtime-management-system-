import { apiClient } from "../../../services/apiClient";

import type {
  Role,
  CreateRoleRequest,
  UpdateRoleRequest,
  UpdateRoleStatusRequest,
  AssignRolesRequest,
} from "../types/role.types";

interface ApiResponse<T> {
  data: T;
}

function unwrap<T>(response: T | ApiResponse<T>): T {
  if (
    response !== null &&
    typeof response === "object" &&
    "data" in response
  ) {
    return (response as ApiResponse<T>).data;
  }

  return response as T;
}

export const roleApi = {

  getAll: async (
    search?: string,
    active?: boolean,
    signal?: AbortSignal
  ): Promise<Role[]> => {

    const { data } = await apiClient.get<
      Role[] | ApiResponse<Role[]>
    >("/roles", {
      params: { search, active },
      signal,
    });

    return unwrap(data);
  },

  getById: async (
    id: number,
    signal?: AbortSignal
  ): Promise<Role> => {

    const { data } = await apiClient.get<
      Role | ApiResponse<Role>
    >(`/roles/${id}`, { signal });

    return unwrap(data);
  },

  create: async (
    request: CreateRoleRequest
  ): Promise<Role> => {

    const { data } = await apiClient.post<
      Role | ApiResponse<Role>
    >("/roles", request);

    return unwrap(data);
  },

  update: async (
    id: number,
    request: UpdateRoleRequest
  ): Promise<Role> => {

    const { data } = await apiClient.put<
      Role | ApiResponse<Role>
    >(`/roles/${id}`, request);

    return unwrap(data);
  },

  updateStatus: async (
    id: number,
    request: UpdateRoleStatusRequest
  ): Promise<Role> => {

    const { data } = await apiClient.patch<
      Role | ApiResponse<Role>
    >(`/roles/${id}/status`, request);

    return unwrap(data);
  },

  getAssignedRoleIds: async (
    userId: number,
    signal?: AbortSignal
  ): Promise<number[]> => {

    const { data } = await apiClient.get<number[]>(
      `/users/${userId}/roles`,
      { signal }
    );

    return data;
  },
  assignRoles: async (
    userId: number,
    request: AssignRolesRequest
  ): Promise<void> => {

    await apiClient.put(
      `/users/${userId}/roles`,
      request
    );
  },
  getPermissionIds: async (roleId: number, signal?: AbortSignal): Promise<number[]> => {
    const { data } = await apiClient.get<number[]>(`/roles/${roleId}/permissions`, { signal });
    return data;
  },
  assignPermissions: async (roleId: number, permissionIds: number[], version: number): Promise<number[]> => {
    const { data } = await apiClient.put<number[]>(`/roles/${roleId}/permissions`, { permissionIds, version });
    return data;
  },
};
