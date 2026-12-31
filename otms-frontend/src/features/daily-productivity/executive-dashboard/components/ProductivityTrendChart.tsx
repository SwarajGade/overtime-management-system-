import {
  Box,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";

import {
  Area,
  AreaChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { ProductivityTrendPoint } from "../types/executiveDashboard.types";

export default function ProductivityTrendChart({
  data,
  range,
  onRangeChange,
}: {
  data: ProductivityTrendPoint[];
  range: string;
  onRangeChange: (value: string) => void;
}) {
  return (
    <Paper
      sx={{
        p: 1.5,
        height: "100%",
        minWidth: 0,
        minHeight: 0,
        borderRadius: 2.5,
        color: "#f5f8ff",
        border: "1.5px solid #258fe8",
        background:
          "linear-gradient(145deg,#071b43,#04112c)",
        boxShadow:
          "0 0 18px #0879dd40,inset 0 0 18px #138cff10",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{
          mb: 1,
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          flexShrink: 0,
        }}
      >
        <Typography
          sx={{
            fontWeight: 950,
            fontSize: 16,
            whiteSpace: "nowrap",
          }}
        >
          📈 Productivity Trend
        </Typography>

        <ToggleButtonGroup
          size="small"
          exclusive
          value={range}
          onChange={(_, value: string | null) =>
            value && onRangeChange(value)
          }
          sx={{
            "& .MuiToggleButton-root": {
              color: "#d5e5ff",
              borderColor: "#35577f",
              px: 1.2,
              py: 0.35,
              fontSize: 10,
              fontWeight: 800,
              textTransform: "none",
            },
            "& .MuiToggleButton-root.Mui-selected": {
              bgcolor: "#0879dc",
              color: "#fff",
              boxShadow: "0 0 10px #159cff80",
            },
          }}
        >
          <ToggleButton value="7 Days">7 Days</ToggleButton>
          <ToggleButton value="30 Days">30 Days</ToggleButton>
          <ToggleButton value="Custom">Custom</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      <Box sx={{ flex: 1, minHeight: 0, width: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 22, right: 12, left: -15, bottom: 0 }}
          >
            <defs>
              <linearGradient
                id="productivityFill"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#13c5ff"
                  stopOpacity={0.5}
                />
                <stop
                  offset="100%"
                  stopColor="#13c5ff"
                  stopOpacity={0.03}
                />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#315174"
              strokeDasharray="3 3"
              vertical
            />

            <XAxis
              dataKey="date"
              tick={{
                fill: "#d8e5f8",
                fontSize: 10,
                fontWeight: 700,
              }}
              axisLine={{ stroke: "#4d6c92" }}
              tickLine={false}
            />

            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(value) => `${value}%`}
              tick={{
                fill: "#d8e5f8",
                fontSize: 10,
              }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip
              contentStyle={{
                background: "#071a3b",
                border: "1px solid #2b91ee",
                borderRadius: 8,
                color: "#fff",
              }}
              formatter={(value) => [
                `${Number(value).toFixed(1)}%`,
                "Productivity",
              ]}
            />

            <Area
              type="monotone"
              dataKey="productivity"
              stroke="#20c4ff"
              strokeWidth={3}
              fill="url(#productivityFill)"
              activeDot={{
                r: 7,
                fill: "#ffe36b",
                stroke: "#fff",
                strokeWidth: 2,
              }}
              dot={{
                r: 4,
                fill: "#20c4ff",
                stroke: "#fff",
                strokeWidth: 1.5,
              }}
            >
              <LabelList
                dataKey="productivity"
                position="top"
                formatter={(value) =>
                  `${Number(value).toFixed(1)}%`
                }
                style={{
                  fill: "#ffffff",
                  fontSize: 11,
                  fontWeight: 900,
                }}
              />
            </Area>
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
}