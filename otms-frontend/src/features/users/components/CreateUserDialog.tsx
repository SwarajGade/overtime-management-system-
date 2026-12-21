import { useState } from "react";

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Autocomplete,
  Stack,
  TextField,
  IconButton,
  InputAdornment,
} from "@mui/material";

import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";

import {
  Controller,
  useForm,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
  createUserSchema,
  passwordRequirements,
} from "../schemas/userSchemas";

import type {
  CreateUserFormValues,
} from "../schemas/userSchemas";

import { useRoles } from "../../roles/hooks/useRoles";
import { useAccess } from "../../auth/hooks/useAccess";
import { useCreateUser } from "../hooks/useUsers";
import { getErrorMessage } from "../../../utils/errorUtils";
import { SUPER_ADMIN_ROLE } from "../../../config/constants";

interface CreateUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const defaultValues: CreateUserFormValues = {
  username: "",
  roleIds: [],
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function CreateUserDialog({
  open,
  onClose,
  onSuccess,
}: CreateUserDialogProps) {
  const createUser = useCreateUser();
  const access = useAccess();

  const canAssignRoles =
    access.data?.roles.includes(SUPER_ADMIN_ROLE) ?? false;

  const { roles, rolesQuery } =
    useRoles(open && canAssignRoles);

  const availableRoles = roles.filter(
    (role) =>
      role.active &&
      role.code !== SUPER_ADMIN_ROLE
  );
  const [showPassword, setShowPassword] =
    useState(false);

  const [serverError, setServerError] =
    useState("");

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues,
  });

  const closeDialog = () => {
    if (createUser.isPending) return;

    reset(defaultValues);
    setServerError("");
    setShowPassword(false);
    createUser.reset();
    onClose();
  };

  const onSubmit = async (
    values: CreateUserFormValues
  ) => {
    setServerError("");

    try {
      await createUser.mutateAsync({
        username: values.username.trim().toLowerCase(),
        fullName: values.fullName.trim(),
        email: values.email.trim() || null,
        roleIds: values.roleIds,
        password: values.password,
      });

      reset(defaultValues);
      setShowPassword(false);
      onSuccess();
      onClose();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <Dialog
      open={open}
      onClose={closeDialog}
      fullWidth
      maxWidth="sm"
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <DialogTitle>
          Create New User
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={3}>
            {serverError && (
              <Alert severity="error">
                {serverError}
              </Alert>
            )}

            <Controller
              name="username"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Username"
                  required
                  autoComplete="off"
                  error={!!errors.username}
                  helperText={errors.username?.message}
                />
              )}
            />
            <Controller
              name="roleIds"
              control={control}
              render={({ field, fieldState }) => (
                <Autocomplete
                  options={availableRoles}
                  disabled={!canAssignRoles || createUser.isPending}
                  loading={rolesQuery.isFetching}
                  value={
                    availableRoles.find(
                      (role) => role.id === field.value[0]
                    ) ?? null
                  }
                  isOptionEqualToValue={(option, value) =>
                    option.id === value.id
                  }
                  getOptionLabel={(role) => role.name}
                  onBlur={field.onBlur}
                  onChange={(_, selectedRole) => {
                    field.onChange(
                      selectedRole ? [selectedRole.id] : []
                    );
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      inputRef={field.ref}
                      label="Role (optional)"
                      error={!!fieldState.error || rolesQuery.isError}
                      helperText={
                        fieldState.error?.message ??
                        (rolesQuery.isError
                          ? getErrorMessage(rolesQuery.error)
                          : canAssignRoles
                            ? "Select a role or assign it later"
                            : "Role assignment requires Super Admin")
                      }
                    />
                  )}
                />
              )}
            />
            <Controller
              name="password"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Temporary Password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  required
                  autoComplete="new-password"
                  error={!!errors.password}
                  helperText={errors.password?.message ?? passwordRequirements}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            aria-label={
                              showPassword
                                ? "Hide passwords"
                                : "Show passwords"
                            }
                            onClick={() =>
                              setShowPassword(
                                (previous) => !previous
                              )
                            }
                            edge="end"
                          >
                            {showPassword ? (
                              <VisibilityOffIcon />
                            ) : (
                              <VisibilityIcon />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              )}
            />

            <Controller
              name="confirmPassword"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Confirm Password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  required
                  autoComplete="new-password"
                  error={!!errors.confirmPassword}
                  helperText={
                    errors.confirmPassword?.message
                  }
                />
              )}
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
                  label="Email (optional)"
                  type="email"
                  error={!!errors.email}
                  helperText={errors.email?.message}
                />
              )}
            />

          </Stack >
        </DialogContent >

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={closeDialog}
            disabled={createUser.isPending}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="contained"
            disabled={createUser.isPending}
          >
            {createUser.isPending
              ? "Creating..."
              : "Create User"}
          </Button>
        </DialogActions>
      </form >
    </Dialog >
  );
}
