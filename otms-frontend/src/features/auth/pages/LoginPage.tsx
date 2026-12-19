
import { useState } from "react";

import {
  Box,
  Button,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
  CircularProgress,
  Divider,
  Alert,
  Stack,
  Autocomplete,
} from "@mui/material";

import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import { useUsernames } from "../hooks/useUsernames";

import {
  loginSchema,
  type LoginFormValues,
} from "../schemas/loginSchema";

import { getErrorMessage } from "../../../utils/errorUtils";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { login } = useAuth();

  const {
    data: usernames = [],
    isLoading: isUsernamesLoading,
    isError: isUsernamesError,
  } = useUsernames();

  const [showPassword, setShowPassword] = useState(false);

  const [serverError, setServerError] = useState<string | null>(
    null
  );

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const {
    ref: passwordRef,
    ...passwordField
  } = register("password");

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);

    try {
      await login(values);

      navigate("/", {
        replace: true,
      });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 420 }}>
      <Box
        sx={{
          width: 64,
          height: 64,
          borderRadius: 3,
          backgroundColor: "#F5F0E5",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          mb: 3,
        }}
      >
        <ShieldOutlinedIcon
          color="primary"
          sx={{ fontSize: 32 }}
        />
      </Box>

      <Typography
        variant="h4"
        sx={{
          fontWeight: 700,
          color: "#0F172A",
          mb: 1,
        }}
      >
        Welcome
      </Typography>

      <Typography
        color="text.secondary"
        sx={{ mt: 1, mb: 4 }}
      >
        Sign in to your enterprise workspace.
      </Typography>

      {location.state?.passwordChanged && (
        <Alert severity="success" sx={{ mb: 2 }}>
          Password changed. Sign in with your new password.
        </Alert>
      )}

      {location.state?.passwordReset && (
        <Alert severity="success" sx={{ mb: 2 }}>
          Password reset. Sign in with your new password.
        </Alert>
      )}

      {serverError && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          onClose={() => setServerError(null)}
        >
          {serverError}
        </Alert>
      )}

      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
      >
        <Stack spacing={3}>

          {/* Username */}
          <Controller
            name="username"
            control={control}
            render={({ field, fieldState }) => (
              <Autocomplete
                freeSolo
                fullWidth
                forcePopupIcon
                openOnFocus
                autoHighlight
                options={usernames}
                loading={isUsernamesLoading}
                disabled={isSubmitting}
                value={field.value || null}
                inputValue={field.value ?? ""}
                onChange={(_, value) => {
                  field.onChange(value ?? "");
                }}
                onInputChange={(_, value, reason) => {
                  if (
                    reason === "input" ||
                    reason === "clear"
                  ) {
                    field.onChange(value);
                  }
                }}
                onBlur={field.onBlur}
                loadingText="Loading usernames..."
                noOptionsText="No usernames found"
                renderInput={(params) => (
                  <TextField
                    {...params}
                    inputRef={field.ref}
                    name={field.name}
                    label="Username"
                    placeholder="Select or enter username"
                    autoComplete="username"
                    autoFocus
                    error={Boolean(fieldState.error)}
                    helperText={
                      fieldState.error?.message ??
                      (isUsernamesError
                        ? "Enter your username manually."
                        : undefined)
                    }
                    slotProps={{
                      ...params.slotProps,
                      input: {
                        ...params.slotProps.input,
                        startAdornment: (
                          <>
                            <InputAdornment position="start">
                              <PersonOutlinedIcon />
                            </InputAdornment>

                            {params.slotProps.input.startAdornment}
                          </>
                        ),
                        endAdornment: (
                          <>
                            {isUsernamesLoading && (
                              <CircularProgress
                                color="inherit"
                                size={18}
                              />
                            )}

                            {params.slotProps.input.endAdornment}
                          </>
                        ),
                      },
                    }}
                  />
                )}
              />
            )}
          />

          {/* Password */}
          <TextField
            {...passwordField}
            inputRef={passwordRef}
            label="Password"
            placeholder="Enter your password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            fullWidth
            disabled={isSubmitting}
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlinedIcon />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      type="button"
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      disabled={isSubmitting}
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

          {/* Sign in */}
          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={isSubmitting}
            sx={{
              py: 1.6,
              borderRadius: 2,
              backgroundColor: "#14243C",
              color: "#FFFFFF",
              fontSize: "1rem",
              fontWeight: 600,
              "&:hover": {
                backgroundColor: "#1E3A5F",
                boxShadow:
                  "0 4px 12px rgba(15, 23, 42, 0.15)",
              },
            }}
          >
            {isSubmitting ? (
              <>
                <CircularProgress
                  size={20}
                  color="inherit"
                  sx={{ mr: 1 }}
                />
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </Stack>
      </Box>

      <Button
        component={Link}
        to="/forgot-password/reset"
        fullWidth
        sx={{ mt: 2 }}
      >
        Forgot password?
      </Button>

      <Typography
        variant="body2"
        color="text.secondary"
        sx={{
          textAlign: "center",
          mt: 3,
        }}
      >
        Contact your administrator for account assistance.
      </Typography>

      <Divider sx={{ my: 3 }} />

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{
          display: "block",
          textAlign: "center",
        }}
      >
        Sanghi Enterprise Workspace . All rights reserved.
      </Typography>
    </Box>
  );
}
