import { useState, type FormEvent } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from "@mui/material";

import MailOutlineIcon from "@mui/icons-material/MailOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { Link, useNavigate } from "react-router-dom";

import { apiClient } from "../../../services/apiClient";
import { getErrorMessage } from "../../../utils/errorUtils";
import { passwordSchema } from "../../users/schemas/userSchemas";

type ResetStep = "EMAIL" | "OTP" | "PASSWORD";

interface VerifyOtpResponse {
  resetToken: string;
}

const STEPS = ["Email", "Verification", "Password"];

const STEP_INDEX: Record<ResetStep, number> = {
  EMAIL: 0,
  OTP: 1,
  PASSWORD: 2,
};

const STEP_DETAILS = {
  EMAIL: {
    title: "Forgot Password",
    description: "Enter your registered email address.",
    buttonLabel: "Send OTP",
    Icon: MailOutlineIcon,
  },
  OTP: {
    title: "Verify OTP",
    description: "Enter the 6-digit verification code.",
    buttonLabel: "Verify OTP",
    Icon: ShieldOutlinedIcon,
  },
  PASSWORD: {
    title: "Reset Password",
    description: "Create a new password for your account.",
    buttonLabel: "Reset Password",
    Icon: LockOutlinedIcon,
  },
};

export default function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<ResetStep>("EMAIL");

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const details = STEP_DETAILS[step];
  const StepIcon = details.Icon;

  async function sendOtp() {
    await apiClient.post("/auth/forgot-password/send-otp", {
      email: email.trim(),
    });

    setOtp("");
    setResetToken("");
    setStep("OTP");

    setSuccess(
      "If your email is registered, a verification code will be sent."
    );
  }

  async function verifyOtp() {
    if (!/^[0-9]{6}$/.test(otp)) {
      setError("Enter a valid 6-digit OTP.");
      return;
    }

    const response = await apiClient.post<{
      data: VerifyOtpResponse;
    }>("/auth/forgot-password/verify-otp", {
      email: email.trim(),
      otp,
    });

    const token = response.data.data.resetToken;

    if (!token) {
      throw new Error("Password reset token was not received.");
    }

    setResetToken(token);
    setOtp("");
    setStep("PASSWORD");

    setSuccess("Email verification successful.");
  }

  async function resetPassword() {
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const validation = passwordSchema.safeParse(newPassword);

    if (!validation.success) {
      setError(
        validation.error.issues[0]?.message ??
        "Invalid password."
      );
      return;
    }

    if (!resetToken) {
      setError("Verification expired. Please request a new OTP.");
      return;
    }

    await apiClient.post("/auth/forgot-password/reset", {
      resetToken,
      newPassword,
    });

    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");

    navigate("/login", {
      replace: true,
      state: {
        passwordReset: true,
      },
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      switch (step) {
        case "EMAIL":
          await sendOtp();
          break;

        case "OTP":
          await verifyOtp();
          break;

        case "PASSWORD":
          await resetPassword();
          break;
      }
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  async function resendOtp() {
    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await sendOtp();
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  function restartVerification() {
    setStep("EMAIL");
    setOtp("");
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setSuccess("");
  }

  const passwordAdornment = (
    <InputAdornment position="end">
      <IconButton
        edge="end"
        aria-label={
          showPassword ? "Hide password" : "Show password"
        }
        onClick={() => setShowPassword((previous) => !previous)}
      >
        {showPassword ? (
          <VisibilityOffIcon />
        ) : (
          <VisibilityIcon />
        )}
      </IconButton>
    </InputAdornment>
  );

  return (
    <Paper
      component="form"
      onSubmit={submit}
      elevation={3}
      sx={{
        width: "100%",
        maxWidth: 440,
        p: { xs: 3, sm: 4 },
        borderRadius: 3,
      }}
    >
      <Stack spacing={3}>
        <Stepper
          activeStep={STEP_INDEX[step]}
          alternativeLabel
        >
          {STEPS.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        <Stack spacing={1} sx={{ alignItems: "center" }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              bgcolor: "action.hover",
              color: "primary.main",
              display: "grid",
              placeItems: "center",
            }}
          >
            <StepIcon fontSize="large" />
          </Box>

          <Typography
            variant="h5"
            sx={{ fontWeight: 600 }}
          >
            {details.title}
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: "center" }}
          >
            {details.description}
          </Typography>
        </Stack>

        {error && (
          <Alert severity="error">{error}</Alert>
        )}

        {success && (
          <Alert severity="success">{success}</Alert>
        )}

        {step === "EMAIL" && (
          <TextField
            label="Registered email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            disabled={saving}
            required
            fullWidth
            autoFocus
          />
        )}

        {step === "OTP" && (
          <Stack spacing={2}>
            <TextField
              label="Email address"
              value={email}
              disabled
              fullWidth
            />

            <TextField
              label="Verification code"
              value={otp}
              onChange={(event) =>
                setOtp(
                  event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 6)
                )
              }
              autoComplete="one-time-code"
              disabled={saving}
              required
              fullWidth
              autoFocus
              slotProps={{
                htmlInput: {
                  maxLength: 6,
                  inputMode: "numeric",
                  style: {
                    letterSpacing: "8px",
                    textAlign: "center",
                    fontSize: "20px",
                  },
                },
              }}
              helperText="OTP is valid for 5 minutes."
            />

            <Stack
              direction="row"
              sx={{
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Typography
                variant="body2"
                color="text.secondary"
              >
                Didn't receive the code?
              </Typography>

              <Button
                type="button"
                size="small"
                disabled={saving}
                onClick={resendOtp}
              >
                Resend OTP
              </Button>
            </Stack>
          </Stack>
        )}

        {step === "PASSWORD" && (
          <Stack spacing={2}>
            <TextField
              label="New password"
              type={showPassword ? "text" : "password"}
              value={newPassword}
              onChange={(event) =>
                setNewPassword(event.target.value)
              }
              autoComplete="new-password"
              disabled={saving}
              required
              fullWidth
              autoFocus
              slotProps={{
                input: {
                  endAdornment: passwordAdornment,
                },
              }}
            />

            <TextField
              label="Confirm password"
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              autoComplete="new-password"
              disabled={saving}
              required
              fullWidth
              error={
                confirmPassword.length > 0 &&
                newPassword !== confirmPassword
              }
              helperText={
                confirmPassword.length > 0 &&
                  newPassword !== confirmPassword
                  ? "Passwords do not match."
                  : undefined
              }
            />
          </Stack>
        )}

        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={saving}
          startIcon={
            saving ? (
              <CircularProgress size={18} color="inherit" />
            ) : undefined
          }
        >
          {saving ? "Please wait..." : details.buttonLabel}
        </Button>

        {step !== "EMAIL" && (
          <Button
            type="button"
            disabled={saving}
            onClick={restartVerification}
          >
            {step === "OTP"
              ? "Change email address"
              : "Request a new OTP"}
          </Button>
        )}

        <Button
          component={Link}
          to="/login"
          startIcon={<ArrowBackIcon />}
        >
          Back to sign in
        </Button>
      </Stack>
    </Paper>
  );
}