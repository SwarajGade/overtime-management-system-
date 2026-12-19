export interface Permission {
  id: number;
  code: string;
  name: string;
  description: string | null;
  moduleCode: string;
  systemPermission: boolean;
  active: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface UpdatePermissionRequest {
  name: string;
  description: string | null;
  version: number;
}

export interface CreatePermissionRequest {
  code: string;
  name: string;
  description: string | null;
  moduleCode: string;
}
