import { useState } from "react";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  Alert,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Typography,
} from "@mui/material";

import { apiClient } from "../../../services/apiClient";

import { permissionApi } from "../../permissions/api/permissionApi";

import { getErrorMessage } from "../../../utils/errorUtils";

import type { Permission } from "../../permissions/types/permission.types";

import type { User } from "../types/user.types";

interface UserPermissionsDialogProps {
  user: User;
  onClose: () => void;
  onSaved: () => void;
}

export default function UserPermissionsDialog({
  user,
  onClose,
  onSaved,
}: UserPermissionsDialogProps) {

  const queryClient = useQueryClient();

  const assignedKey = [
    "user-permissions",
    user.id,
  ] as const;

  // Retrieve available permissions
  const permissions = useQuery({
    queryKey: ["permissions"],

    queryFn: ({ signal }) =>
      permissionApi.list(signal),
  });

  // Retrieve user's individual permissions
  const assigned = useQuery({
    queryKey: assignedKey,

    queryFn: async ({ signal }) => {

      const response = await apiClient.get<{
        data: number[];
      }>(
        `/users/${user.id}/permissions`,
        { signal }
      );

      return response.data.data;
    },
  });

  const [selection, setSelection] =
    useState<number[] | null>(null);

  const selected =
    selection ?? assigned.data ?? [];

  const available =
    permissions.data ?? [];

  const activeIds = new Set(
    available
      .filter((permission) => permission.active)
      .map((permission) => permission.id)
  );

  const invalidIds = selected.filter(
    (id) => !activeIds.has(id)
  );

  const ready =
    permissions.isSuccess &&
    assigned.isSuccess &&
    !permissions.isFetching &&
    !assigned.isFetching;

  const changed =
    selection !== null &&
    (
      selected.length !== assigned.data?.length ||
      selected.some(
        (id) => !assigned.data?.includes(id)
      )
    );

  // Update individual permissions
  const save = useMutation({

    mutationFn: (permissionIds: number[]) =>
      apiClient.put(
        `/users/${user.id}/permissions`,
        { permissionIds }
      ),

    onSuccess: async () => {

      await Promise.all([

        queryClient.invalidateQueries({
          queryKey: assignedKey,
        }),

        queryClient.invalidateQueries({
          queryKey: ["access"],
        }),

      ]);

      onSaved();
    },
  });

  // Group permissions by module
  const groups = available
    .filter((permission) => permission.active)
    .reduce<Record<string, Permission[]>>(
      (result, permission) => {

        (
          result[permission.moduleCode] ??= []
        ).push(permission);

        return result;
      },
      {}
    );

  const canSave =
    ready &&
    changed &&
    !save.isPending &&
    invalidIds.length === 0;

  const togglePermission = (
    id: number,
    checked: boolean
  ) => {

    save.reset();

    setSelection((current) => {

      const values =
        current ?? assigned.data ?? [];

      return checked
        ? [...new Set([...values, id])]
        : values.filter(
            (value) => value !== id
          );
    });
  };

  const handleSave = () => {

    if (!canSave) return;

    save.mutate(selected);
  };

  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      onClose={
        save.isPending ? undefined : onClose
      }
    >

      <DialogTitle>
        Individual Rights — {user.fullName}
      </DialogTitle>

      <DialogContent dividers>

        <Stack spacing={2}>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            Assign additional rights to this user only.
            Permissions inherited from roles are not
            modified by this dialog.
          </Typography>

          {(permissions.isError ||
            assigned.isError) && (
              <Alert severity="error">
                {getErrorMessage(
                  permissions.error ?? assigned.error
                )}
              </Alert>
            )}

          {save.isError && (
            <Alert severity="error">
              {getErrorMessage(save.error)}
            </Alert>
          )}

          {(permissions.isPending ||
            assigned.isPending) && (
              <CircularProgress size={24} />
            )}

          {ready && invalidIds.length > 0 && (

            <Alert severity="warning">

              Some existing rights are inactive or
              unavailable. Uncheck them before saving,
              or cancel to preserve existing assignments.

              <Stack>

                {invalidIds.map((id) => (

                  <FormControlLabel
                    key={id}
                    label={
                      available.find(
                        (permission) =>
                          permission.id === id
                      )?.name ?? `Permission #${id}`
                    }
                    control={
                      <Checkbox
                        checked
                        disabled={save.isPending}
                        onChange={() =>
                          togglePermission(id, false)
                        }
                      />
                    }
                  />

                ))}

              </Stack>

            </Alert>
          )}

          {Object.entries(groups)
            .sort(([first], [second]) =>
              first.localeCompare(second)
            )
            .map(([module, items]) => (

              <Stack key={module}>

                <Typography
                  variant="subtitle1"
                  sx={{ fontWeight: 700 }}
                >
                  {module.replaceAll("_", " ")}
                </Typography>

                {items.map((permission) => (

                  <FormControlLabel
                    key={permission.id}
                    label={permission.name}
                    control={
                      <Checkbox
                        checked={selected.includes(
                          permission.id
                        )}
                        disabled={
                          !ready || save.isPending
                        }
                        onChange={(_, checked) =>
                          togglePermission(
                            permission.id,
                            checked
                          )
                        }
                      />
                    }
                  />

                ))}

              </Stack>

            ))}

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
            : "Save Rights"}
        </Button>

      </DialogActions>

    </Dialog>
  );
}