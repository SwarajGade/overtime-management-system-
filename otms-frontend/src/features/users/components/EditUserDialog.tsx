import { useState } from "react";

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
} from "@mui/material";

import {
  Controller,
  useForm,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
  updateUserSchema,
} from "../schemas/userSchemas";

import type {
  UpdateUserFormValues,
} from "../schemas/userSchemas";

import type { User } from "../types/user.types";

import { useUpdateUser } from "../hooks/useUsers";
import { ROLE_LABELS } from "../../../config/constants";
import { getErrorMessage } from "../../../utils/errorUtils";

interface EditUserDialogProps {
  user: User;
  canChangeRole: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditUserDialog({
  user,
  canChangeRole,
  onClose,
  onSuccess,
}: EditUserDialogProps) {
  const updateUser = useUpdateUser();

  const [serverError, setServerError] =
    useState("");

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      fullName: user.fullName,
      email: user.email ?? "",
      role: user.role,
    },
  });

  const onSubmit = async (
    values: UpdateUserFormValues
  ) => {
    setServerError("");

    try {
      await updateUser.mutateAsync({
        id: user.id,
        request: {
          fullName: values.fullName,
          email: values.email || null,
          role: values.role,
        },
      });

      onSuccess();
      onClose();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <Dialog
      open
      onClose={() => {
        if (!updateUser.isPending) onClose();
      }}
      fullWidth
      maxWidth="sm"
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <DialogTitle>Edit User</DialogTitle>

        <DialogContent dividers>
          <Stack spacing={3}>
            {serverError && (
              <Alert severity="error">
                {serverError}
              </Alert>
            )}

            <TextField
              label="Username"
              value={user.username}
              disabled
              helperText="Username cannot be modified"
            />

            <Controller
              name="fullName"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Full Name"
                  required
                  error={!!errors.fullName}
                  helperText={errors.fullName?.message}
                />
              )}
            />

            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Email Address"
                  type="email"
                  error={!!errors.email}
                  helperText={errors.email?.message}
                />
              )}
            />

            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Role"
                  select
                  disabled={!canChangeRole}
                  required
                  error={!!errors.role}
                  helperText={errors.role?.message ?? (!canChangeRole ? "Only Super Admin can change roles" : undefined)}
                >
                  {Object.entries(ROLE_LABELS).map(
                    ([value, label]) => (
                      <MenuItem
                        key={value}
                        value={value}
                      >
                        {label}
                      </MenuItem>
                    )
                  )}
                </TextField>
              )}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={onClose}
            disabled={updateUser.isPending}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="contained"
            disabled={updateUser.isPending}
          >
            {updateUser.isPending
              ? "Saving..."
              : "Save Changes"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
