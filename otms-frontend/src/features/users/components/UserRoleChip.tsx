import { Chip, type ChipProps } from "@mui/material";

import type { RoleType } from "../../../types/common.types";

import { ROLE_LABELS } from "../../../config/constants";

const roleColors: Record<RoleType, ChipProps["color"]> = {
  SUPER_ADMIN: "secondary",
  ADMIN: "default",
  SUPERVISOR: "primary",
  PRODUCTION_MANAGER: "warning",
  GENERAL_MANAGER: "success",
  MANAGEMENT: "info",
  EMPLOYEE: "default",
};

interface UserRoleChipProps {
  role: RoleType;
}

export default function UserRoleChip({
  role,
}: UserRoleChipProps) {
  return (
    <Chip
      label={ROLE_LABELS[role] ?? role}
      color={roleColors[role] ?? "default"}
      size="small"
      variant="outlined"
      sx={
        role === "SUPER_ADMIN"
          ? {
              color: "#9864f3",
              borderColor: "#8348e7",
              backgroundColor: "rgba(124, 58, 237, 0.06)",
              fontWeight: 600,
            }
          : undefined
      }
    />
  );
}
