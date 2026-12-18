import type { RoleType } from "../../../types/common.types";
import type { PaginationParams } from "../../../types/api.types";

export interface User {
  id: number;
  username: string;
  fullName: string;
  email: string | null;
  role: RoleType;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  employeeId?: number | null;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  fullName: string | null;
  email: string | null;
  role: RoleType;
  employeeId?: number | null;
}

export interface UpdateUserRequest {
  fullName: string;
  email: string | null;
  role: RoleType;
}

export interface UpdateUserStatusRequest {
  active: boolean;
}

export interface ResetPasswordRequest {
  newPassword: string;
}

export interface UserFilters extends PaginationParams {
  search?: string;
  role?: RoleType;
  active?: boolean;
}
