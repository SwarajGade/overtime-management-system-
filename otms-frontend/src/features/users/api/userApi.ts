import { apiClient } from "../../../services/apiClient";

import type {
  ApiResponse,
  PageResponse,
} from "../../../types/api.types";

import type {
  User,
  UserFilters,
  CreateUserRequest,
  UpdateUserRequest,
  UpdateUserStatusRequest,
  ResetPasswordRequest,
} from "../types/user.types";

export const userApi = {
  async getAvailableEmployees(): Promise<AvailableEmployee[]> {
    const response = await apiClient.get<ApiResponse<AvailableEmployee[]>>("/users/available-employees");
    return response.data.data;
  },
  async getUsers(
    params: UserFilters
  ): Promise<PageResponse<User>> {
    const response = await apiClient.get<
      ApiResponse<PageResponse<User>>
    >("/users", { params });

    return response.data.data;
  },

  async getUserById(id: number): Promise<User> {
    const response = await apiClient.get<
      ApiResponse<User>
    >(`/users/${id}`);

    return response.data.data;
  },

  async createUser(
    request: CreateUserRequest
  ): Promise<User> {
    const response = await apiClient.post<
      ApiResponse<User>
    >("/users", request);

    return response.data.data;
  },

  async updateUser(
    id: number,
    request: UpdateUserRequest
  ): Promise<User> {
    const response = await apiClient.put<
      ApiResponse<User>
    >(`/users/${id}`, request);

    return response.data.data;
  },

  async updateUserStatus(
    id: number,
    request: UpdateUserStatusRequest
  ): Promise<void> {
    await apiClient.patch(
      `/users/${id}/status`,
      request
    );
  },

  async resetPassword(
    id: number,
    request: ResetPasswordRequest
  ): Promise<void> {
    await apiClient.patch(
      `/users/${id}/password`,
      request
    );
  },
};

export interface AvailableEmployee {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentName: string;
  designation: string | null;
  email: string | null;
}
