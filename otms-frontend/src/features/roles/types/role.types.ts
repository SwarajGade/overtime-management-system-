export interface Role {
  id: number;
  code: string;
  name: string;
  description: string | null;
  systemRole: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface CreateRoleRequest {
  code: string;
  name: string;
  description?: string;
}

export interface UpdateRoleRequest {
  name: string;
  description?: string;
  version: number;
}

export interface UpdateRoleStatusRequest {
  active: boolean;
  version: number;
}

export interface AssignRolesRequest {
  roleIds: number[];
}

// Role filtering types

export type RoleStatusFilter =
  | "ALL"
  | "ACTIVE"
  | "INACTIVE";

export interface RoleFilter {
  search: string;
  status: RoleStatusFilter;
}