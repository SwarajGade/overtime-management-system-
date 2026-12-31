import { Box, Paper, Stack, Typography } from "@mui/material";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import type { WorkTypeShare } from "../types/executiveDashboard.types";

export default function WorkTypeDistributionChart({
  items,
}: {
  items: WorkTypeShare[];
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
      <Typography
        sx={{
          fontWeight: 950,
          fontSize: 14,
          mb: 1,
        }}
      >
        🟡 Work Type Distribution
      </Typography>

      <Stack
        direction="row"
        spacing={1}
        sx={{
          alignItems: "center",
          height: "calc(100% - 30px)",
          minHeight: 0,
        }}
      >
        <Box
          sx={{
            width: "54%",
            height: "100%",
            minWidth: 0,
            position: "relative",
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={items}
                dataKey="quantity"
                nameKey="name"
                innerRadius="57%"
                outerRadius="88%"
                paddingAngle={2}
                stroke="#071b43"
                strokeWidth={2}
              >
                {items.map((item) => (
                  <Cell
                    key={item.name}
                    fill={item.color}
                  />
                ))}
              </Pie>

              <Tooltip
                contentStyle={{
                  background: "#071a3b",
                  border: "1px solid #2b91ee",
                  borderRadius: 8,
                  color: "#fff",
                }}
                formatter={(value) => [
                  Number(value).toLocaleString("en-IN"),
                  "Quantity",
                ]}
              />
            </PieChart>
          </ResponsiveContainer>

          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "grid",
              placeContent: "center",
              textAlign: "center",
              pointerEvents: "none",
            }}
          >
            <Typography
              sx={{
                fontSize: { xs: 17, sm: 23 },
                fontWeight: 950,
              }}
            >
              100%
            </Typography>

            <Typography
              sx={{
                fontSize: 10,
                color: "#b7cce8",
              }}
            >
              Total
            </Typography>
          </Box>
        </Box>

        <Stack
          spacing={{ xs: 0.8, sm: 1.3 }}
          sx={{
            flex: 1,
            minWidth: 0,
          }}
        >
          {items.map((item) => (
            <Stack
              key={item.name}
              direction="row"
              spacing={0.7}
              sx={{
                alignItems: "center",
                minWidth: 0,
              }}
            >
              <Box
                sx={{
                  width: 11,
                  height: 11,
                  borderRadius: "50%",
                  bgcolor: item.color,
                  flexShrink: 0,
                  boxShadow: `0 0 7px ${item.color}`,
                }}
              />

              <Typography
                sx={{
                  fontSize: { xs: 9, sm: 11 },
                  fontWeight: 700,
                  flex: 1,
                  minWidth: 0,
                }}
                noWrap
              >
                {item.name}
              </Typography>

              <Typography
                sx={{
                  fontSize: { xs: 9, sm: 11 },
                  fontWeight: 900,
                }}
              >
                {item.percentage.toFixed(1)}%
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Stack>
    </Paper>
  );
}