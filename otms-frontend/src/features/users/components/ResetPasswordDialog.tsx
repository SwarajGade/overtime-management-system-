import { useState } from "react";

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  Controller,
  useForm,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
  resetPasswordSchema,
  passwordRequirements,
} from "../schemas/userSchemas";

import type {
  ResetPasswordFormValues,
} from "../schemas/userSchemas";

import type { User } from "../types/user.types";

import { useResetPassword } from "../hooks/useUsers";
import { getErrorMessage } from "../../../utils/errorUtils";

interface ResetPasswordDialogProps {
  user: User;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ResetPasswordDialog({
  user,
  onClose,
  onSuccess,
}: ResetPasswordDialogProps) {
  const resetPassword = useResetPassword();

  const [serverError, setServerError] =
    useState("");

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (
    values: ResetPasswordFormValues
  ) => {
    setServerError("");

    try {
      await resetPassword.mutateAsync({
        id: user.id,
        request: {
          newPassword: values.newPassword,
        },
      });

      reset();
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
        if (!resetPassword.isPending) onClose();
      }}
      fullWidth
      maxWidth="xs"
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <DialogTitle>Reset Password</DialogTitle>

        <DialogContent dividers>
          <Stack spacing={3}>
            {serverError && (
              <Alert severity="error">
                {serverError}
              </Alert>
            )}

            <Typography
              variant="body2"
              color="text.secondary"
            >
              Reset password for{" "}
              <strong>{user.fullName}</strong>
              {" "}({user.username}).
            </Typography>

            <Alert severity="warning">
              Resetting the password ends existing sessions.
              The user must change this temporary password at their next sign-in.
            </Alert>

            <Controller
              name="newPassword"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Temporary Password"
                  type="password"
                  required
                  autoComplete="new-password"
                  error={!!errors.newPassword}
                  helperText={errors.newPassword?.message ?? passwordRequirements}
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
                  type="password"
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
            onClick={onClose}
            disabled={resetPassword.isPending}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="contained"
            color="warning"
            disabled={resetPassword.isPending}
          >
            {resetPassword.isPending
              ? "Resetting..."
              : "Reset Password"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
