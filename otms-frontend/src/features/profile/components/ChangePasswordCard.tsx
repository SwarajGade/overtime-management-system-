import { useState } from "react";

import {
  Box,
  Collapse,
  Divider,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ExpandMoreOutlinedIcon from "@mui/icons-material/ExpandMoreOutlined";

import ChangePasswordForm from "../../../../src/components/ChangePasswordForm";

export default function ChangePasswordCard() {
  const [expanded, setExpanded] = useState(false);

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 3,
        borderRadius: 3,
        borderColor: "#E2E8F0",
      }}
    >
      {/* Section Header */}
      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          alignItems: "center",
        }}
      >
        {/* Lock Icon */}
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: 2.5,
            backgroundColor: "#F5F1E5",
            color: "#92763C",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <LockOutlinedIcon />
        </Box>

        {/* Section Information */}
        <Box sx={{ flex: 1 }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 600,
              fontSize: "1.1rem",
              color: "#17243A",
            }}
          >
            Change Password
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            Update your password to keep your account secure.
          </Typography>
        </Box>

        {/* Expand / Collapse Button */}
        <IconButton
          onClick={() => setExpanded((previous) => !previous)}
          aria-expanded={expanded}
          aria-controls="change-password-content"
          aria-label={
            expanded
              ? "Collapse change password"
              : "Expand change password"
          }
          sx={{
            color: "#64748B",
            backgroundColor: "#F1F5F9",
            transform: expanded
              ? "rotate(180deg)"
              : "rotate(0deg)",
            transition: "transform 0.25s ease-in-out",

            "&:hover": {
              backgroundColor: "#E2E8F0",
            },
          }}
        >
          <ExpandMoreOutlinedIcon />
        </IconButton>
      </Stack>

      {/* Expandable Password Form */}
      <Collapse
        in={expanded}
        timeout={300}
        unmountOnExit
        id="change-password-content"
      >
        <Stack spacing={2.5} sx={{ mt: 2.5 }}>
          <Divider />

          <ChangePasswordForm />

          <Typography
            variant="caption"
            color="text.secondary"
          >
            You will be signed out after successfully
            updating your password.
          </Typography>
        </Stack>
      </Collapse>
    </Paper>
  );
}