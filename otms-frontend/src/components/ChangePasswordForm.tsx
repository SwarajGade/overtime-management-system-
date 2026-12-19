import { useState, type FormEvent } from "react";

import {
  Alert,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
} from "@mui/material";

import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";

import { useNavigate } from "react-router-dom";

import { authApi } from "../features/auth/api/authApi";


import { useAuth } from "../features/auth/hooks/useAuth";


import { getErrorMessage } from "../utils/errorUtils";



import {
  passwordRequirements,
  passwordSchema,
} from "../features/users/schemas/userSchemas";


interface ChangePasswordFormProps {
  temporaryPassword?: boolean;
}

export default function ChangePasswordForm({
  temporaryPassword = false,
}: ChangePasswordFormProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] =
    useState(false);

  const [showNewPasswords, setShowNewPasswords] =
    useState(false);

  const currentPasswordLabel = temporaryPassword
    ? "Temporary password"
    : "Current password";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setError("");

    const values = new FormData(event.currentTarget);

    const currentPassword = String(
      values.get("currentPassword") ?? ""
    );

    const newPassword = String(
      values.get("newPassword") ?? ""
    );

    const confirmation = String(
      values.get("confirmation") ?? ""
    );

    if (!currentPassword) {
      setError("Current password is required.");
      return;
    }

    if (newPassword !== confirmation) {
      setError("New passwords do not match.");
      return;
    }

    if (newPassword === currentPassword) {
      setError(
        "New password must be different from your current password."
      );
      return;
    }

    const validation = passwordSchema.safeParse(newPassword);

    if (!validation.success) {
      setError(
        validation.error.issues[0]?.message ??
          passwordRequirements
      );
      return;
    }

    setSaving(true);

    try {
      await authApi.changePassword({
        currentPassword,
        newPassword,
      });

      logout();

      navigate("/login", {
        replace: true,
        state: {
          passwordChanged: true,
        },
      });
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack
      component="form"
      onSubmit={submit}
      spacing={2.5}
    >
      {error && (
        <Alert severity="error">
          {error}
        </Alert>
      )}

      {/* Current Password */}
      <TextField
        fullWidth
        required
        disabled={saving}
        label={currentPasswordLabel}
        name="currentPassword"
        type={showCurrentPassword ? "text" : "password"}
        autoComplete="current-password"
        slotProps={{
          htmlInput: {
            maxLength: 72,
          },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  type="button"
                  edge="end"
                  disabled={saving}
                  aria-label={
                    showCurrentPassword
                      ? "Hide current password"
                      : "Show current password"
                  }
                  onClick={() =>
                    setShowCurrentPassword((current) => !current)
                  }
                >
                  {showCurrentPassword ? (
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

      {/* New Password */}
      <TextField
        fullWidth
        required
        disabled={saving}
        label="New password"
        name="newPassword"
        type={showNewPasswords ? "text" : "password"}
        autoComplete="new-password"
        helperText={passwordRequirements}
        slotProps={{
          htmlInput: {
            minLength: 8,
            maxLength: 72,
          },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  type="button"
                  edge="end"
                  disabled={saving}
                  aria-label={
                    showNewPasswords
                      ? "Hide new passwords"
                      : "Show new passwords"
                  }
                  onClick={() =>
                    setShowNewPasswords((current) => !current)
                  }
                >
                  {showNewPasswords ? (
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

      {/* Confirm Password */}
      <TextField
        fullWidth
        required
        disabled={saving}
        label="Confirm new password"
        name="confirmation"
        type={showNewPasswords ? "text" : "password"}
        autoComplete="new-password"
        slotProps={{
          htmlInput: {
            maxLength: 72,
          },
        }}
      />

      {/* Form Actions */}
      <Stack
        direction={{
          xs: "column",
          sm: "row",
        }}
        spacing={1.5}
        sx={{
          justifyContent: "flex-end",
        }}
      >
        {temporaryPassword ? (
          <Button
            type="button"
            disabled={saving}
            onClick={logout}
          >
            Sign out
          </Button>
        ) : (
          <Button
            type="reset"
            variant="outlined"
            color="inherit"
            disabled={saving}
            onClick={() => {
              setError("");
              setShowCurrentPassword(false);
              setShowNewPasswords(false);
            }}
          >
            Clear
          </Button>
        )}

        <Button
          type="submit"
          variant="contained"
          disabled={saving}
          startIcon={
            saving ? (
              <CircularProgress
                size={16}
                color="inherit"
              />
            ) : undefined
          }
        >
          {saving ? "Updating..." : "Update Password"}
        </Button>
      </Stack>
    </Stack>
  );
}