
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

import { useAuth } from "../../auth/hooks/useAuth";

import PageHeader from "../../../components/common/PageHeader";

import { ROLE_LABELS } from "../../../config/constants";

import ProfileBanner from "../components/ProfileBanner";
import ProfileInformation from "../components/ProfileInformation";
import { apiClient } from "../../../services/apiClient";
import { getErrorMessage } from "../../../utils/errorUtils";
import type { ApiResponse } from "../../../types/api.types";

export default function ProfilePage() {

  const { user } = useAuth();
  const [codes, setCodes] = useState<string[] | null>(null);
  const [recoveryError, setRecoveryError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");

  async function generateCodes() {
    setGenerating(true); setRecoveryError("");
    try {
      const response = await apiClient.post<ApiResponse<string[]>>("/auth/recovery-codes", { currentPassword });
      setCodes(response.data.data);
      setCurrentPassword("");
    } catch (error) {
      setRecoveryError(getErrorMessage(error));
    } finally {
      setGenerating(false);
    }
  }

  if (!user) {
    return null;
  }

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 1100,
        mx: "auto",
      }}
    >
      <Stack spacing={2}>

        {/* Page Heading */}
        <PageHeader
          title="My Profile"
          description="View your personal and account information."
        />

        {/* Profile Identity */}
        <ProfileBanner
          fullName={user.fullName}
          role={ROLE_LABELS[user.role]}
          active={user.active}
        />

        {/* Account Information */}
        <ProfileInformation
          username={user.username}
          email={user.email}
          createdAt={user.createdAt}
        />

        {user.role === "SUPER_ADMIN" && <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h6">Password recovery codes</Typography>
            <Typography variant="body2" color="text.secondary">
              Save these codes somewhere private. Each code can reset your password once.
              Generating a new set cancels all previous codes.
            </Typography>
            {recoveryError && <Alert severity="error">{recoveryError}</Alert>}
            <TextField label="Current password" type="password" value={currentPassword}
              autoComplete="current-password" onChange={(event) => setCurrentPassword(event.target.value)} />
            <Button variant="outlined" disabled={generating || !currentPassword} onClick={generateCodes}>
              {codes ? "Generate new codes" : "Generate recovery codes"}
            </Button>
            {codes && <Alert severity="warning">These codes are shown only now. Save them before leaving this page.</Alert>}
            {codes && <Box component="ol" sx={{ my: 0 }}>
              {codes.map((code) => <li key={code}><Typography component="code" sx={{ fontFamily: "monospace" }}>{code}</Typography></li>)}
            </Box>}
          </Stack>
        </Paper>}

        {/* Account Assistance */}
        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: "center",
            justifyContent: "center",
            py: 1,
          }}
        >
          <InfoOutlinedIcon
            sx={{
              fontSize: 18,
              color: "#64748B",
            }}
          />

          <Typography
            variant="caption"
            color="text.secondary"
          >
            Contact your administrator to update
            account information.
          </Typography>
        </Stack>

      </Stack>
    </Box>
  );
}
