import {
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import ChangePasswordForm from "../../../../src/components/ChangePasswordForm";

export default function ChangePasswordPage() {
  return (
    <Paper
      sx={{
        width: "100%",
        maxWidth: 440,
        p: 4,
      }}
    >
      <Stack spacing={2.5}>
        <Typography variant="h4">
          Change Password
        </Typography>

        <Typography color="text.secondary">
          Replace your temporary password before accessing
          the SANGHI workspace.
        </Typography>

        <ChangePasswordForm temporaryPassword />
      </Stack>
    </Paper>
  );
}