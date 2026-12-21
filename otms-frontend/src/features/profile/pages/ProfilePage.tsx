import {
  Box,
  Stack,
  Typography,
} from "@mui/material";

import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

import { useAuth } from "../../auth/hooks/useAuth";

import PageHeader from "../../../components/common/PageHeader";

import { ROLE_LABELS } from "../../../config/constants";

import ProfileBanner from "../components/ProfileBanner";
import ProfileInformation from "../components/ProfileInformation";
import ChangePasswordCard from "../components/ChangePasswordCard";

export default function ProfilePage() {
  const { user } = useAuth();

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
          role={ROLE_LABELS[user.role] ?? user.role}
          active={user.active}
        />

        {/* Account Information */}
        <ProfileInformation
          username={user.username}
          email={user.email}
          createdAt={user.createdAt}
        />

        {/* Change Password */}
        <ChangePasswordCard />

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
