
import { Box, Stack, Typography } from "@mui/material";

import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";

interface CompanyBrandProps {
  size?: "small" | "large";
  darkBackground?: boolean;
}

export default function CompanyBrand({
  size = "small",
  darkBackground = true,
}: CompanyBrandProps) {
  const isLarge = size === "large";

  const brandColor = darkBackground
    ? "#D4B77A"
    : "#8B7038";

  const subtitleColor = darkBackground
    ? "#E2E8F0"
    : "#475569";

  return (
    <Stack
      direction="row"
      spacing={isLarge ? 2 : 1.5}
      sx={{
        alignItems: "center",
        width: "fit-content",
      }}
    >
      {/* Company Icon */}
      <BusinessOutlinedIcon
        sx={{
          fontSize: isLarge ? 44 : 32,
          color: brandColor,
          flexShrink: 0,
        }}
      />

      {/* Company Name and Subtitle */}
      <Box>
        <Typography
          component="div"
          sx={{
            fontSize: isLarge ? "2.5rem" : "1.4rem",
            fontWeight: 700,
            letterSpacing: isLarge ? 4 : 3,
            lineHeight: 1.2,
            color: brandColor,
          }}
        >
          SANGHI
        </Typography>

        <Typography
          component="div"
          sx={{
            fontSize: isLarge ? "0.75rem" : "0.6rem",
            fontWeight: 500,
            letterSpacing: isLarge ? 3 : 1.5,
            color: subtitleColor,
            mt: 0.5,
          }}
        >
          ENTERPRISE WORKSPACE
        </Typography>
      </Box>
    </Stack>
  );
}
