import type { OutpassRequest } from "../flowApi";

export type OutpassPrintData = Pick<
  OutpassRequest,
  | "id"
  | "passNumber"
  | "passTypeName"
  | "employeeCode"
  | "employeeName"
  | "departmentName"
  | "designation"
  | "issuedAt"
  | "allowedMinutes"
  | "reason"
  | "issuedByName"
  | "issuedByDesignation"
  | "verificationRequired"
  | "returnRequired"
  | "status"
>;