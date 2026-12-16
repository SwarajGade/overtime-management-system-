import type { RoleType } from "./common.types";
import type { PermissionCode } from "../features/users/types/permissions";

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  email: string | null;
  role: RoleType;
  employeeId: number | null;
  employeeCode: string | null;
  permissions: PermissionCode[];
  departmentIds: number[];
  employeeIds: number[];
  fullAccess: boolean;
  active: boolean;
  passwordChangeRequired: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}
