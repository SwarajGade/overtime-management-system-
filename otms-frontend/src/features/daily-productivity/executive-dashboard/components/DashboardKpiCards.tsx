import {
  AccessTimeRounded,
  QueryStatsRounded,
  TrackChangesRounded,
  TrendingDownRounded,
  TrendingUpRounded,
} from "@mui/icons-material";

import { Box, Paper, Stack, Typography } from "@mui/material";
import type { DashboardKpi } from "../types/executiveDashboard.types";

const icons = {
  time: AccessTimeRounded,
  top: TrendingUpRounded,
  average: QueryStatsRounded,
  target: TrackChangesRounded,
};

const cardColors: Record<
  string,
  { accent: string; background: string }
> = {
  time: {
    accent: "#29c5ff",
    background: "linear-gradient(135deg,#063a69,#071b42 70%)",
  },
  top: {
    accent: "#38f58c",
    background: "linear-gradient(135deg,#064c38,#071b42 70%)",
  },
  average: {
    accent: "#d34aff",
    background: "linear-gradient(135deg,#48136e,#071b42 70%)",
  },
  target: {
    accent: "#ffb52e",
    background: "linear-gradient(135deg,#70400a,#071b42 70%)",
  },
};

export default function DashboardKpiCards({
  items,
}: {
  items: DashboardKpi[];
}) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2,minmax(0,1fr))",
          lg: "repeat(4,minmax(0,1fr))",
        },
        gap: 1.5,
        height: "100%",
      }}
    >
      {items.map((item) => {
        const Icon = icons[item.icon];
        const style = cardColors[item.icon] ?? {
          accent: item.accent,
          background: "linear-gradient(135deg,#12345c,#071b42)",
        };

        return (
          <Paper
            key={item.label}
            sx={{
              p: { xs: 1.2, sm: 1.6 },
              minWidth: 0,
              minHeight: 0,
              height: "100%",
              color: "#f7fbff",
              borderRadius: 2.5,
              border: `2px solid ${style.accent}`,
              background: style.background,
              boxShadow: `0 0 14px ${style.accent}65, inset 0 0 15px ${style.accent}15`,
              display: "flex",
              alignItems: "center",
              gap: { xs: 1, sm: 1.5 },
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                color: style.accent,
                display: "flex",
                flexShrink: 0,
                filter: `drop-shadow(0 0 8px ${style.accent})`,
                "& svg": {
                  fontSize: { xs: 30, sm: 44 },
                },
              }}
            >
              <Icon />
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: { xs: 19, sm: 29 },
                  fontWeight: 950,
                  lineHeight: 1.1,
                  whiteSpace: "nowrap",
                }}
              >
                {item.value}
              </Typography>

              <Typography
                sx={{
                  fontSize: { xs: 9, sm: 13 },
                  fontWeight: 850,
                  lineHeight: 1.35,
                }}
              >
                {item.label}
              </Typography>

              <Stack
                direction="row"
                spacing={0.3}
                sx={{
                  alignItems: "center",
                  mt: 0.3,
                }}
              >
                {item.trend === "up" ? (
                  <TrendingUpRounded
                    sx={{ fontSize: 13, color: "#55e58b" }}
                  />
                ) : (
                  <TrendingDownRounded
                    sx={{ fontSize: 13, color: "#ff7182" }}
                  />
                )}

                <Typography
                  sx={{
                    fontSize: { xs: 8, sm: 10 },
                    color:
                      item.trend === "up" ? "#66e99a" : "#ff8794",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.change} vs previous period
                </Typography>
              </Stack>
            </Box>
          </Paper>
        );
      })}
    </Box>
  );
}