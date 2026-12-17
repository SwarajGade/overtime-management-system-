import { useState } from "react";

import {
  Alert,
  Autocomplete,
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
import { useAuth } from "../../auth/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { userApi } from "../api/userApi";

interface CreateUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const defaultValues: CreateUserFormValues = {
  username: "",
  role: "SUPERVISOR",
  employeeId: 0,
  password: "",
  confirmPassword: "",
};

export default function CreateUserDialog({
  open,
  onClose,
  onSuccess,
}: CreateUserDialogProps) {
  const createUser = useCreateUser();
  const { user: currentUser } = useAuth();
  const availableEmployees = useQuery({
    queryKey: ["available-employees"],
    queryFn: userApi.getAvailableEmployees,
    enabled: open,
  });

  const [showPassword, setShowPassword] =
    useState(false);

  const [serverError, setServerError] =
    useState("");

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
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
        username: values.username,
        fullName: null,
        email: null,
        role: values.role,
        employeeId: values.employeeId,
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
              name="employeeId"
              control={control}
              render={({ field }) => (
                <Autocomplete
                  options={availableEmployees.data ?? []}
                  loading={availableEmployees.isPending}
                  value={(availableEmployees.data ?? []).find(e => e.id === field.value) ?? null}
                  onChange={(_, employee) => {
                    field.onChange(employee?.id ?? 0);
                    if (employee) setValue("username", employee.employeeCode.toLowerCase().replace(/[^a-z0-9._-]/g, "-"));
                  }}
                  getOptionLabel={employee => `${employee.fullName} (${employee.employeeCode})`}
                  renderInput={params => <TextField {...params} label="Employee" required
                    error={!!errors.employeeId || availableEmployees.isError}
                    helperText={errors.employeeId?.message ?? (availableEmployees.isError ? getErrorMessage(availableEmployees.error) : "Select an employee without a user account")} />}
                />
              )}
            />
            {watch("employeeId") > 0 && <Alert severity="info">
              {(() => { const employee = availableEmployees.data?.find(e => e.id === watch("employeeId"));
                return employee ? `${employee.fullName} · ${employee.departmentName}${employee.designation ? ` · ${employee.designation}` : ""}${employee.email ? ` · ${employee.email}` : ""}` : ""; })()}
            </Alert>}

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
                  {Object.entries(ROLE_LABELS).filter(([value]) => value !== "SUPER_ADMIN" && (value !== "ADMIN" || currentUser?.role === "SUPER_ADMIN")).map(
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
