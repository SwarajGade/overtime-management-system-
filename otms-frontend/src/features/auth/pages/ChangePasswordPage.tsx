import { useState, type FormEvent } from "react";
import { Alert, Button, IconButton, InputAdornment, Paper, Stack, TextField, Typography } from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../../../services/apiClient";
import { getErrorMessage } from "../../../utils/errorUtils";
import { useAuth } from "../hooks/useAuth";
import { passwordRequirements, passwordSchema } from "../../users/schemas/userSchemas";

export default function ChangePasswordPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showTemporaryPassword, setShowTemporaryPassword] = useState(false);
  const [showNewPasswords, setShowNewPasswords] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const values = new FormData(event.currentTarget);
    const currentPassword = String(values.get("currentPassword") ?? "");
    const newPassword = String(values.get("newPassword") ?? "");
    if (newPassword !== values.get("confirmation")) {
      setError("New passwords do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setError("Choose a password different from your temporary password.");
      return;
    }
    const validation = passwordSchema.safeParse(newPassword);
    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? passwordRequirements);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiClient.post("/auth/change-password", { currentPassword, newPassword });
      logout();
      navigate("/login", { replace: true, state: { passwordChanged: true } });
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Paper component="form" onSubmit={submit} sx={{ width: "100%", maxWidth: 440, p: 4 }}>
      <Stack spacing={2}>
        <Typography variant="h4">Change Password</Typography>
        <Typography>Replace your temporary password before accessing OTMS.</Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label="Temporary password" name="currentPassword"
          type={showTemporaryPassword ? "text" : "password"} required
          autoComplete="current-password"
          slotProps={{ htmlInput: { maxLength: 72 }, input: { endAdornment: (
            <InputAdornment position="end">
              <IconButton type="button" edge="end" disabled={saving}
                aria-label={showTemporaryPassword ? "Hide temporary password" : "Show temporary password"}
                onClick={() => setShowTemporaryPassword((current) => !current)}>
                {showTemporaryPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ) } }} />
        <TextField label="New password" name="newPassword" type={showNewPasswords ? "text" : "password"} required
          autoComplete="new-password" helperText={passwordRequirements}
          slotProps={{ htmlInput: { minLength: 8, maxLength: 72 }, input: { endAdornment: (
            <InputAdornment position="end">
              <IconButton type="button" edge="end" disabled={saving}
                aria-label={showNewPasswords ? "Hide new passwords" : "Show new passwords"}
                onClick={() => setShowNewPasswords((current) => !current)}>
                {showNewPasswords ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ) } }} />
        <TextField label="Confirm new password" name="confirmation" type={showNewPasswords ? "text" : "password"} required
          autoComplete="new-password" slotProps={{ htmlInput: { maxLength: 72 } }} />
        <Button type="submit" variant="contained" disabled={saving}>Change Password</Button>
        <Button disabled={saving} onClick={logout}>Sign out</Button>
      </Stack>
    </Paper>
  );
}
