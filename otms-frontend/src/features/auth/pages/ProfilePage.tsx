import {
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Typography,
} from "@mui/material";

import { useAuth } from "../hooks/useAuth";

import PageHeader from
  "../../../components/common/PageHeader";

import { ROLE_LABELS } from
  "../../../config/constants";

export default function ProfilePage() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  const details = [
    {
      label: "Full Name",
      value: user.fullName,
    },
    {
      label: "Username",
      value: user.username,
    },
    {
      label: "Email",
      value: user.email || "Not provided",
    },
    {
      label: "Role",
      value: ROLE_LABELS[user.role],
    },
    {
      label: "Account Created",
      value: new Date(
        user.createdAt
      ).toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
      }),
    },
  ];

  return (
    <>
      <PageHeader
        title="My Profile"
        description="View your account information"
      />

      <Card sx={{ maxWidth: 700 }}>
        <CardContent sx={{ p: 3 }}>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              mb: 3,
            }}
          >
            <Avatar
              sx={{
                width: 64,
                height: 64,
                bgcolor: "primary.main",
              }}
            >
              {user.fullName.charAt(0)}
            </Avatar>

            <Box>
              <Typography variant="h5">
                {user.fullName}
              </Typography>

              <Typography color="text.secondary">
                {ROLE_LABELS[user.role]}
              </Typography>
            </Box>
          </Box>

          <Divider />

          {details.map((detail) => (
            <Box
              key={detail.label}
              sx={{ py: 2 }}
            >
              <Typography
                variant="caption"
                color="text.secondary"
              >
                {detail.label}
              </Typography>

              <Typography>
                {detail.value}
              </Typography>
            </Box>
          ))}

          <Chip
            label={user.active ? "Active" : "Inactive"}
            color={user.active ? "success" : "error"}
          />

        </CardContent>
      </Card>
    </>
  );
}