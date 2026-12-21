import { useState } from "react";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { roleApi } from "../../roles/api/roleApi";
import { useRoles } from "../../roles/hooks/useRoles";
import { userKeys } from "../hooks/useUsers";
import { getErrorMessage } from "../../../utils/errorUtils";
import { SUPER_ADMIN_ROLE } from "../../../config/constants";

import type { User } from "../types/user.types";

interface UserRolesDialogProps {
  user: User;
  onClose: () => void;
  onSaved: () => void;
}

const KEEP_CURRENT = "__KEEP_CURRENT__";

export default function UserRolesDialog({
  user,
  onClose,
  onSaved,
}: UserRolesDialogProps) {

  const queryClient = useQueryClient();

  const { roles, rolesQuery } = useRoles();

  const assignedRoleKey = [
    "user-roles",
    user.id,
  ] as const;

  // Retrieve existing role assignments
  const assigned = useQuery({
    queryKey: assignedRoleKey,

    queryFn: ({ signal }) =>
      roleApi.getAssignedRoleIds(user.id, signal),
  });

  const [selection, setSelection] =
    useState<string | null>(null);

  // Only active and assignable roles
  const availableRoles = roles.filter(
    (role) =>
      role.active &&
      role.code !== SUPER_ADMIN_ROLE
  );

  const assignedIds = assigned.data ?? [];

  const soleAssigned =
    assignedIds.length === 1
      ? availableRoles.find(
          (role) => role.id === assignedIds[0]
        )
      : undefined;

  const currentValue =
    assignedIds.length === 0
      ? ""
      : soleAssigned
        ? String(soleAssigned.id)
        : KEEP_CURRENT;

  const selectedValue = selection ?? currentValue;

  const validSelection =
    selectedValue === "" ||
    availableRoles.some(
      (role) => String(role.id) === selectedValue
    );

  const loading =
    rolesQuery.isFetching ||
    assigned.isFetching ||
    rolesQuery.isPending ||
    assigned.isPending;

  const queryError =
    rolesQuery.isError || assigned.isError;

  // Save selected role
  const save = useMutation({

    mutationFn: (roleIds: number[]) =>
      roleApi.assignRoles(user.id, { roleIds }),

    onSuccess: async () => {

      await Promise.all([

        queryClient.invalidateQueries({
          queryKey: userKeys.all,
        }),

        queryClient.invalidateQueries({
          queryKey: assignedRoleKey,
        }),

        queryClient.invalidateQueries({
          queryKey: ["access"],
        }),

      ]);

      onSaved();
    },
  });

  const canSave =
    !loading &&
    !queryError &&
    !save.isPending &&
    selection !== null &&
    selectedValue !== currentValue &&
    selectedValue !== KEEP_CURRENT &&
    validSelection;

  const currentRoleNames = assignedIds
    .map((id) =>
      roles.find((role) => role.id === id)?.name ??
      user.assignedRoles?.find(
        (role) => role.id === id
      )?.name ??
      `Role #${id}`
    )
    .join(", ");

  const handleSave = () => {

    if (!canSave) return;

    const roleIds =
      selectedValue === ""
        ? []
        : [Number(selectedValue)];

    save.mutate(roleIds);
  };

  return (
    <Dialog
      open
      onClose={save.isPending ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >

      <DialogTitle>
        Assign Role — {user.fullName}
      </DialogTitle>

      <DialogContent dividers>

        <Stack spacing={2} sx={{ pt: 1 }}>

          {queryError && (
            <Alert severity="error">
              {getErrorMessage(
                rolesQuery.error ?? assigned.error
              )}
            </Alert>
          )}

          {save.isError && (
            <Alert severity="error">
              {getErrorMessage(save.error)}
            </Alert>
          )}

          <Typography
            variant="body2"
            color="text.secondary"
          >
            Current role: {
              assigned.isSuccess
                ? currentRoleNames || "Not assigned"
                : loading
                  ? "Loading..."
                  : "Unavailable"
            }
          </Typography>

          {assigned.isSuccess &&
            assignedIds.length > 1 && (
              <Alert severity="warning">
                This user has multiple existing roles.
                Selecting one role will replace all
                current role assignments.
              </Alert>
            )}

          <TextField
            select
            label="Role (optional)"
            value={selectedValue}
            disabled={
              loading ||
              queryError ||
              save.isPending
            }
            onChange={(event) => {
              save.reset();
              setSelection(event.target.value);
            }}
            slotProps={{
              inputLabel: {
                shrink: true,
              },
              select: {
                displayEmpty: true,
              },
            }}
            helperText="Selecting No role assigned removes all role assignments."
          >

            {currentValue === KEEP_CURRENT && (
              <MenuItem value={KEEP_CURRENT}>
                Keep current assignments
              </MenuItem>
            )}

            {!validSelection &&
              selectedValue !== KEEP_CURRENT && (
                <MenuItem
                  value={selectedValue}
                  disabled
                >
                  Selected role is no longer available
                </MenuItem>
              )}

            <MenuItem value="">
              No role assigned
            </MenuItem>

            {availableRoles.map((role) => (
              <MenuItem
                key={role.id}
                value={String(role.id)}
              >
                {role.name}
              </MenuItem>
            ))}

          </TextField>

          <Alert severity="info">
            Individual user rights are preserved.
            The affected user must sign in again
            after a role change.
          </Alert>

        </Stack>

      </DialogContent>

      <DialogActions sx={{ p: 2 }}>

        <Button
          onClick={onClose}
          disabled={save.isPending}
        >
          Cancel
        </Button>

        <Button
          variant="contained"
          disabled={!canSave}
          onClick={handleSave}
        >
          {save.isPending
            ? "Saving..."
            : "Save Role"}
        </Button>

      </DialogActions>

    </Dialog>
  );
}
