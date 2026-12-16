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
import UserAccessFields from "./UserAccessFields";

interface EditUserDialogProps {
  user: User;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditUserDialog({
  user,
  onClose,
  onSuccess,
}: EditUserDialogProps) {
  const updateUser = useUpdateUser();

  const [serverError, setServerError] =
    useState("");

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      fullName: user.fullName,
      email: user.email ?? "",
      role: user.role,
      employeeId: user.employeeId ?? 0,
      permissions: user.permissions ?? [],
      departmentIds: user.departmentIds ?? [],
      employeeIds: user.employeeIds ?? [],
    },
  });
  const access = {
    employeeId: watch("employeeId"),
    permissions: watch("permissions"),
    departmentIds: watch("departmentIds"),
    employeeIds: watch("employeeIds"),
  };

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
          employeeId: values.employeeId,
          permissions: values.permissions,
          departmentIds: values.departmentIds,
          employeeIds: values.employeeIds,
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
                  required
                  error={!!errors.role}
                  helperText={errors.role?.message}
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
            <UserAccessFields value={access} employeeError={errors.employeeId?.message}
              onChange={(next) => {
                setValue("employeeId", next.employeeId, { shouldValidate: true });
                setValue("permissions", next.permissions);
                setValue("departmentIds", next.departmentIds);
                setValue("employeeIds", next.employeeIds);
              }} />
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
