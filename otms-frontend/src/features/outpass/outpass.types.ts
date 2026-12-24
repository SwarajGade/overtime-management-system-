export type MovementType = "INTERNAL" | "EXTERNAL";

// Independent numbering sequences for outpass categories.
export type OutpassNumberPrefix = "OP" | "GP";

export type OutpassStatus =
  | "CREATED"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "VERIFIED"
  | "EXITED"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED";

export type PassTypeStatusFilter =
  | "ALL"
  | "ACTIVE"
  | "INACTIVE";

export interface OutpassType {
  id: number;
  code: string;
  name: string;
  description: string | null;
  colorCode: string;
  movementType: MovementType;
  numberPrefix: OutpassNumberPrefix;

  defaultDurationMinutes: number | null;
  maxDurationMinutes: number | null;

  approvalRequired: boolean;
  verificationRequired: boolean;
  returnRequired: boolean;
  reasonRequired: boolean;

  active: boolean;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface CreateOutpassTypeRequest {
  code: string;
  name: string;
  description: string | null;
  colorCode: string;
  movementType: MovementType;
  numberPrefix: OutpassNumberPrefix;

  defaultDurationMinutes: number | null;
  maxDurationMinutes: number | null;

  approvalRequired: boolean;
  verificationRequired: boolean;
  returnRequired: boolean;
  reasonRequired: boolean;
}

// The code cannot be modified after creation.
// Version is required for optimistic locking.

export type UpdateOutpassTypeRequest =
  Omit<CreateOutpassTypeRequest, "code"> & {
    version: number;
  };

export interface UpdateOutpassTypeStatusRequest {
  active: boolean;
  version: number;
}

// =========================================================
// OUTPASS TYPE FORM VALUES
// =========================================================

export interface OutpassTypeFormValues {
  code: string;
  name: string;
  description: string;
  colorCode: string;
  movementType: MovementType;
  numberPrefix: OutpassNumberPrefix;

  defaultDurationMinutes: string;
  maxDurationMinutes: string;

  approvalRequired: boolean;
  verificationRequired: boolean;
  returnRequired: boolean;
  reasonRequired: boolean;
}