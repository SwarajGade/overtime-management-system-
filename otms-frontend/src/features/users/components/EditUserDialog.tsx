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
} from "@mui/material";

import {
  Controller,
  useForm,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { updateUserSchema } from "../schemas/userSchemas";

import type { UpdateUserFormValues } from "../schemas/userSchemas";
import type { User } from "../types/user.types";

import { useUpdateUser } from "../hooks/useUsers";
import { getErrorMessage } from "../../../utils/errorUtils";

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

  const [serverError, setServerError] = useState("");

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),

    defaultValues: {
      fullName: user.fullName,
      email: user.email ?? "",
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
          fullName: values.fullName.trim(),
          email: values.email.trim() || null,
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
        if (!updateUser.isPending) {
          onClose();
        }
      }}
      fullWidth
      maxWidth="sm"
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <DialogTitle>
          Edit User
        </DialogTitle>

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
                  label="Email Address (optional)"
                  type="email"
                  error={!!errors.email}
                  helperText={errors.email?.message}
                />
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