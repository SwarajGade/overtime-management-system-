
import {
  Box,
  Card,
  CardContent,
  Stack,
  Typography,
  Skeleton,
} from "@mui/material";

import type { SvgIconComponent } from "@mui/icons-material";

interface StatCardProps {
  label: string;
  value?: number | string;
  icon: SvgIconComponent;
  color: string;
  backgroundColor: string;
  unit?: string;
  loading?: boolean;
}

export default function StatCard({
  label,
  value,
  icon: Icon,
  color,
  backgroundColor,
  unit,
  loading = false,
}: StatCardProps) {
  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        borderRadius: 3,
        borderColor: "#E2E8F0",
        backgroundColor: "#FFFFFF",
        borderTop: `3px solid ${color}`,
        transition: "box-shadow 0.2s ease",

        "&:hover": {
          boxShadow:
            "0 6px 20px rgba(15, 23, 42, 0.08)",
        },
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Typography
            variant="body2"
            sx={{
              color: "#64748B",
              fontWeight: 500,
            }}
          >
            {label}
          </Typography>

          <Box
            sx={{
              width: 44,
              height: 44,
              flexShrink: 0,
              borderRadius: 2.5,
              backgroundColor,
              color,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon sx={{ fontSize: 24 }} />
          </Box>
        </Stack>

        {loading ? (
          <Skeleton
            variant="text"
            width={90}
            height={55}
          />
        ) : (
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: "baseline",
              mt: 1.5,
            }}
          >
            <Typography
              variant="h4"
              sx={{
                color: "#0F172A",
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {value ?? "—"}
            </Typography>

            {unit && value !== undefined && (
              <Typography
                variant="caption"
                color="text.secondary"
              >
                {unit}
              </Typography>
            )}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
