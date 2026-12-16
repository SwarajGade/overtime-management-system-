import type { RoleType } from "../../../types/common.types";
import type { PaginationParams } from "../../../types/api.types";
import type { PermissionCode } from "./permissions";

export interface UserAccess {
  employeeId: number;
  permissions: PermissionCode[];
  departmentIds: number[];
  employeeIds: number[];
}

export interface User extends Omit<UserAccess, "employeeId"> {
  id: number;
  username: string;
  fullName: string;
  email: string | null;
  role: RoleType;
  employeeId: number | null;
  employeeCode: string | null;
  fullAccess: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserRequest extends UserAccess {
  username: string;
  password: string;
  fullName: string;
  email: string | null;
  role: RoleType;
}

export interface UpdateUserRequest extends UserAccess {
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
