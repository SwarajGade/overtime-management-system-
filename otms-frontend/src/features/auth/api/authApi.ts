import { apiClient } from "../../../services/apiClient";

import type {
  ApiResponse,
} from "../../../types/api.types";

import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
} from "../../../types/auth.types";

export const authApi = {
  async login(
    request: LoginRequest
  ): Promise<LoginResponse> {
    const response = await apiClient.post<
      ApiResponse<LoginResponse>
    >("/auth/login", request);

    return response.data.data;
  },

  async getCurrentUser(): Promise<AuthUser> {
    const response = await apiClient.get<
      ApiResponse<AuthUser>
    >("/auth/me");

    return response.data.data;
  },
  getUsernames: async (): Promise<string[]> => {
    const { data } = await apiClient.get<
      ApiResponse<string[]>
    >("/auth/usernames");

    return data.data;
  },
  async changePassword(request: {
    currentPassword: string;
    newPassword: string;
  }): Promise<void> {
    await apiClient.post<ApiResponse<void>>(
      "/auth/change-password",
      request
    );
  },
};