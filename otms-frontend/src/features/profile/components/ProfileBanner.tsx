
import {
  Avatar,
  Box,
  Card,
  Chip,
  Stack,
  Typography,
} from "@mui/material";

interface ProfileBannerProps {
  fullName: string;
  role: string;
  active: boolean;
}

export default function ProfileBanner({
  fullName,
  role,
  active,
}: ProfileBannerProps) {

  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join("")
    .toUpperCase();

  return (
    <Card
      variant="outlined"
      sx={{
        borderRadius: 3,
        borderColor: "#E2E8F0",
        overflow: "hidden",
      }}
    >
      {/* Profile Cover */}
      <Box
        sx={{
          height: { xs: 80, sm: 110 },

          background:
            "linear-gradient(120deg, #0F172A 0%, #1E293B 65%, #334155 100%)",

          position: "relative",
          overflow: "hidden",

          "&::after": {
            content: '""',
            position: "absolute",
            inset: 0,

            background:
              "repeating-linear-gradient(135deg, transparent 0px, transparent 35px, rgba(212,183,122,0.05) 35px, rgba(212,183,122,0.05) 70px)",
          },
        }}
      >
        <Typography
          sx={{
            position: "absolute",
            top: 20,
            right: 24,
            color: "#D4B77A",
            fontSize: "0.75rem",
            fontWeight: 600,
            letterSpacing: 3,
            zIndex: 1,
          }}
        >
          SANGHI
        </Typography>
      </Box>

      {/* Profile Identity */}
      <Stack
        direction="row"
        spacing={2}
        sx={{
          p: { xs: 2, sm: 3 },
          alignItems: "center",
          flexWrap: "wrap",
          rowGap: 2,
        }}
      >
        <Avatar
          sx={{
            width: { xs: 60, sm: 76 },
            height: { xs: 60, sm: 76 },

            bgcolor: "#F3EBDD",
            color: "#8B7038",

            fontSize: {
              xs: "1.4rem",
              sm: "1.8rem",
            },

            fontWeight: 700,
            border: "3px solid #FFFFFF",
          }}
        >
          {initials}
        </Avatar>

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              color: "#0F172A",
              overflowWrap: "anywhere",
              fontSize: {
                xs: "1.2rem",
                sm: "1.5rem",
              },
            }}
          >
            {fullName}
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.5 }}
          >
            {role}
          </Typography>
        </Box>

        <Chip
          label={active ? "Active" : "Inactive"}
          size="small"
          sx={{
            fontWeight: 600,

            bgcolor: active
              ? "#D1FAE5"
              : "#FEE2E2",

            color: active
              ? "#047857"
              : "#B91C1C",
          }}
        />
      </Stack>
    </Card>
  );
}
