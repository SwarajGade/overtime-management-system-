import { Chip } from "@mui/material";

import type { ChipProps } from "@mui/material";
import type { RoleType } from "../../../types/common.types";

import { ROLE_LABELS } from "../../../config/constants";

const roleColors: Record<
  RoleType,
  ChipProps["color"]
> = {
  ADMIN: "secondary",
  SUPERVISOR: "primary",
  PRODUCTION_MANAGER: "warning",
  GENERAL_MANAGER: "success",
  MANAGEMENT: "info",
};

interface UserRoleChipProps {
  role: RoleType;
}

export default function UserRoleChip({
  role,
}: UserRoleChipProps) {
  return (
    <Chip
      label={ROLE_LABELS[role]}
      color={roleColors[role]}
      size="small"
      variant="outlined"
    />
  );
}
