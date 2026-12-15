
import {
  Box,
  Card,
  CardContent,
  Divider,
  Stack,
  Typography,
} from "@mui/material";

import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import AlternateEmailOutlinedIcon from "@mui/icons-material/AlternateEmailOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";

import ProfileInfoItem from "./ProfileInfoItem";

interface ProfileInformationProps {
  username: string;
  email?: string | null;
  createdAt: string;
}

export default function ProfileInformation({
  username,
  email,
  createdAt,
}: ProfileInformationProps) {

  const createdDate = new Date(createdAt);

  const formattedDate = Number.isNaN(
    createdDate.getTime()
  )
    ? "Not available"
    : createdDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      });

  const details = [
    {
      label: "Username",
      value: username,
      icon: AlternateEmailOutlinedIcon,
    },
    {
      label: "Email address",
      value: email?.trim() || "Not provided",
      icon: EmailOutlinedIcon,
    },
    {
      label: "Account created",
      value: formattedDate,
      icon: CalendarMonthOutlinedIcon,
    },
  ];

  return (
    <Card
      variant="outlined"
      sx={{
        borderRadius: 3,
        borderColor: "#E2E8F0",
      }}
    >
      <CardContent
        sx={{
          p: { xs: 2, sm: 3 },
        }}
      >
        {/* Section Heading */}
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: "center" }}
        >
          <PersonOutlineIcon
            sx={{
              color: "#8B7038",
              fontSize: 28,
            }}
          />

          <Box>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                color: "#0F172A",
              }}
            >
              Account Information
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
            >
              Your registered account details
            </Typography>
          </Box>
        </Stack>

        <Divider sx={{ my: 2.5 }} />

        {/* Account Details */}
        <Box
          sx={{
            display: "grid",

            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
            },

            columnGap: 4,
            rowGap: 3,
          }}
        >
          {details.map((detail) => (
            <ProfileInfoItem
              key={detail.label}
              label={detail.label}
              value={detail.value}
              icon={detail.icon}
            />
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}
