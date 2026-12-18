import { useState, type FormEvent } from "react";
import { Alert, Button, Paper, Stack, TextField, Typography } from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import { apiClient } from "../../../services/apiClient";
import { getErrorMessage } from "../../../utils/errorUtils";
import { passwordSchema } from "../../users/schemas/userSchemas";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const values = new FormData(event.currentTarget);
    const username = String(values.get("username") ?? "").trim();
    const recoveryCode = String(values.get("recoveryCode") ?? "").trim();
    const newPassword = String(values.get("newPassword") ?? "");
    if (newPassword !== values.get("confirmPassword")) {
      setError("Passwords do not match."); return;
    }
    const validation = passwordSchema.safeParse(newPassword);
    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? "Invalid password."); return;
    }
    setSaving(true); setError("");
    try {
      await apiClient.post("/auth/forgot-password/reset", { username, recoveryCode, newPassword });
      navigate("/login", { replace: true, state: { passwordReset: true } });
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  return <Paper component="form" onSubmit={submit} sx={{ width: "100%", maxWidth: 440, p: 4 }}>
    <Stack spacing={2}>
      <Typography variant="h5">Reset Super Admin password</Typography>
      <Typography variant="body2" color="text.secondary">
        Enter a recovery code saved from your profile. Each code works once. If you have no code,
        use the server recovery command.
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField label="Username" name="username" required autoComplete="username" />
      <TextField label="Recovery code" name="recoveryCode" required autoComplete="off" />
      <TextField label="New password" name="newPassword" type="password" required autoComplete="new-password" />
      <TextField label="Confirm password" name="confirmPassword" type="password" required autoComplete="new-password" />
      <Button type="submit" variant="contained" disabled={saving}>Reset password</Button>
      <Button component={Link} to="/login">Back to sign in</Button>
    </Stack>
  </Paper>;
}
