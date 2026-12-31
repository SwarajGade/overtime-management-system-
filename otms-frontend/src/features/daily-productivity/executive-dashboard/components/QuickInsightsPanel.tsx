import {
  CheckCircleRounded,
  LightbulbRounded,
} from "@mui/icons-material";

import {
  Box,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import type { DashboardInsight } from "../types/executiveDashboard.types";

export default function QuickInsightsPanel({
  items,
}: {
  items: DashboardInsight[];
}) {
  return (
    <Paper
      sx={{
        p: 1.5,
        height: "100%",
        minHeight: 0,
        borderRadius: 2.5,
        color: "#f5f8ff",
        border: "1.5px solid #2679d8",
        background:
          "linear-gradient(145deg,#071b43,#04112c)",
        boxShadow: "0 0 18px #0879dd40",
        overflow: "hidden",
      }}
    >
      <Stack
        direction="row"
        spacing={0.8}
        sx={{
          alignItems: "center",
          mb: 1.5,
        }}
      >
        <LightbulbRounded
          sx={{
            color: "#ffdc59",
            fontSize: 23,
            filter: "drop-shadow(0 0 6px #ffdc59)",
          }}
        />

        <Typography
          sx={{
            fontWeight: 950,
            fontSize: 14,
          }}
        >
          Quick Insights
        </Typography>
      </Stack>

      <Stack spacing={1.5}>
        {items.map((item, index) => {
          const warning = item.type === "warning";

          return (
            <Stack
              key={index}
              direction="row"
              spacing={1}
              sx={{
                alignItems: "flex-start",
              }}
            >
              <Box
                sx={{
                  width: 23,
                  height: 23,
                  borderRadius: "50%",
                  flexShrink: 0,
                  display: "grid",
                  placeItems: "center",
                  bgcolor: warning ? "#a65d18" : "#19b96b",
                  boxShadow: warning
                    ? "0 0 9px #ffb64b70"
                    : "0 0 9px #55df8970",
                }}
              >
                <CheckCircleRounded
                  sx={{
                    color: "#fff",
                    fontSize: 17,
                  }}
                />
              </Box>

              <Typography
                sx={{
                  fontSize: { xs: 10, sm: 12 },
                  fontWeight: 650,
                  lineHeight: 1.5,
                  color: "#f1f6ff",
                }}
              >
                {item.message}
              </Typography>
            </Stack>
          );
        })}
      </Stack>
    </Paper>
  );
}