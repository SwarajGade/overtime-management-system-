export type OutpassMode =
  | "create"
  | "requests"
  | "approvals"
  | "verification"
  | "gate"
  | "outside"
  | "reports";

export type OutpassAction =
  | "approve"
  | "reject"
  | "verify"
  | "verify-reject"
  | "out"
  | "in"
  | "cancel";

export const OUTPASS_PAGE_SIZE = 50;

export const OUTPASS_MODE_LABELS: Record<OutpassMode, string> = {
  create: "Create Outpass",
  requests: "Outpass Requests",
  approvals: "Outpass Approvals",
  verification: "Checking Centre",
  gate: "Gate Entry / Exit",
  outside: "Currently Outside",
  reports: "Outpass Reports",
};

export const OUTPASS_STATUSES = [
  "",
  "PENDING_APPROVAL",
  "APPROVED",
  "VERIFIED",
  "EXITED",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

export const PRINTABLE_OUTPASS_STATUSES = new Set(["APPROVED", "VERIFIED", "EXITED"]);
export const CANCELLABLE_OUTPASS_STATUSES = new Set(["PENDING_APPROVAL", "APPROVED", "VERIFIED"]);
export const CHECKPOINT_OUTPASS_ACTIONS = new Set<OutpassAction>(["verify", "verify-reject", "out", "in"]);
export const REJECTION_OUTPASS_ACTIONS = new Set<OutpassAction>(["reject", "verify-reject"]);
