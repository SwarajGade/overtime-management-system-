
import {
  Box,
  Stack,
  Typography,
} from "@mui/material";

import type {
  SvgIconComponent,
} from "@mui/icons-material";

interface ProfileInfoItemProps {
  label: string;
  value: string;
  icon: SvgIconComponent;
}

export default function ProfileInfoItem({
  label,
  value,
  icon: Icon,
}: ProfileInfoItemProps) {

  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{
        alignItems: "center",
        minWidth: 0,
      }}
    >
      <Box
        sx={{
          width: 44,
          height: 44,
          flexShrink: 0,
          borderRadius: 2,
          bgcolor: "#F1F5F9",
          color: "#64748B",

          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon sx={{ fontSize: 22 }} />
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="caption"
          sx={{
            color: "#64748B",
            display: "block",
            mb: 0.5,
          }}
        >
          {label}
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: "#0F172A",
            fontWeight: 600,
            overflowWrap: "anywhere",
          }}
        >
          {value}
        </Typography>
      </Box>
    </Stack>
  );
}
