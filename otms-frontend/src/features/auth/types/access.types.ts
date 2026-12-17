export interface EnterpriseApplication {
  id: number;
  code: string;
  name: string;
  description: string | null;
  iconIdentifier: string | null;
  internalRoute: string | null;
  externalUrl: string | null;
  displayOrder: number;
  availability: "ACTIVE" | "UPCOMING" | "MAINTENANCE" | "DISABLED";
  active: boolean;
  showUpcomingToAll: boolean;
  version: number;
  requiredPermissions: string[];
}

export interface AccessSnapshot {
  roles: string[];
  permissions: string[];
  applications: EnterpriseApplication[];
}
