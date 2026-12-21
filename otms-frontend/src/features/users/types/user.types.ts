import type { PaginationParams } from "../../../types/api.types";

export interface AssignedRole {
  id: number;
  code: string;
  name: string;
  active: boolean;
}

export interface RoleFilterOption {
  id: number;
  name: string;
  active: boolean;
}

export interface User {
  id: number;
  username: string;
  fullName: string;
  email: string | null;
  role: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  employeeId?: number | null;
  assignedRoles: AssignedRole[];
}

export interface CreateUserRequest {
  username: string;
  fullName: string;
  email: string | null;
  roleIds?: number[];
  password: string;
}
export interface UpdateUserRequest {
  fullName: string;
  email: string | null;
}

export interface UpdateUserStatusRequest {
  active: boolean;
}

export interface ResetPasswordRequest {
  newPassword: string;
}

export interface UserFilters extends PaginationParams {
  search?: string;
  roleId?: number;
  unassigned?: boolean;
  active?: boolean;
}
