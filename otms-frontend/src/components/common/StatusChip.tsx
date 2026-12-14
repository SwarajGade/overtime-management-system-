import { Chip } from "@mui/material";
import type { ChipProps } from "@mui/material";

import type {
  OvertimeStatus,
} from "../../types/common.types";

import {
  OVERTIME_STATUS_LABELS,
} from "../../config/constants";

const statusColors:
  Record<OvertimeStatus, ChipProps["color"]> = {
    DRAFT: "default",
    PENDING_PRODUCTION_APPROVAL: "warning",
    PRODUCTION_REJECTED: "error",
    PENDING_GENERAL_MANAGER_APPROVAL: "warning",
    GENERAL_MANAGER_REJECTED: "error",
    PENDING_MANAGEMENT_APPROVAL: "info",
    MANAGEMENT_REJECTED: "error",
    APPROVED: "success",
  };

interface StatusChipProps {
  status: OvertimeStatus;
}

export default function StatusChip({
  status,
}: StatusChipProps) {
  return (
    <Chip
      label={OVERTIME_STATUS_LABELS[status]}
      color={statusColors[status]}
      size="small"
      variant="outlined"
    />
  );
}
