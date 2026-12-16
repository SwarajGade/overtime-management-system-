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

import { useCreateUser } from "../hooks/useUsers";
import { ROLE_LABELS } from "../../../config/constants";
import { getErrorMessage } from "../../../utils/errorUtils";
import UserAccessFields from "./UserAccessFields";

interface CreateUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const defaultValues: CreateUserFormValues = {
  username: "",
  fullName: "",
  email: "",
  role: "SUPERVISOR",
  password: "",
  confirmPassword: "",
  employeeId: 0,
  permissions: [],
  departmentIds: [],
  employeeIds: [],
};

export default function CreateUserDialog({
  open,
  onClose,
  onSuccess,
}: CreateUserDialogProps) {
  const createUser = useCreateUser();

  const [showPassword, setShowPassword] =
    useState(false);

  const [serverError, setServerError] =
    useState("");

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues,
  });
  const access = {
    employeeId: watch("employeeId"),
    permissions: watch("permissions"),
    departmentIds: watch("departmentIds"),
    employeeIds: watch("employeeIds"),
  };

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
        username: values.username,
        fullName: values.fullName,
        email: values.email || null,
        role: values.role,
        password: values.password,
        employeeId: values.employeeId,
        permissions: values.permissions,
        departmentIds: values.departmentIds,
        employeeIds: values.employeeIds,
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
                  select
                  label="Role"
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

            <UserAccessFields value={access} employeeError={errors.employeeId?.message}
              onChange={(next) => {
                setValue("employeeId", next.employeeId, { shouldValidate: true });
                setValue("permissions", next.permissions);
                setValue("departmentIds", next.departmentIds);
                setValue("employeeIds", next.employeeIds);
              }} />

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
          </Stack>
        </DialogContent>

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
      </form>
    </Dialog>
  );
}
