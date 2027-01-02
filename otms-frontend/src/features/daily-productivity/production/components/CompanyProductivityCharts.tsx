
import { useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  LabelList,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Box,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import type { ReactNode } from "react";

import DonutLargeRoundedIcon from "@mui/icons-material/DonutLargeRounded";

import type {
  ProductivityTrendPoint,
  WorkTypePerformance,
} from "../types/companyProductivity.types";

// ======================================================
// SHARED PANEL STYLE
// ======================================================

const panelSx = {
  position: "relative",
  overflow: "hidden",
  background:
    "linear-gradient(145deg, #071A42 0%, #061332 55%, #04112D 100%)",
  border: "1px solid rgba(48,150,255,.78)",
  boxShadow: `
    0 0 8px rgba(0,132,255,.16),
    0 0 18px rgba(0,132,255,.10),
    inset 0 0 18px rgba(20,100,210,.08)
  `,
  color: "#F4F8FF",
  borderRadius: "16px",
};

// ======================================================
// PRODUCTIVITY TREND CHART
// ======================================================

interface ProductivityTrendChartProps {
  data: ProductivityTrendPoint[];
  showTitle?: boolean;
  actions?: ReactNode;
  loading?: boolean;
  emptyMessage?: string;
}

export function ProductivityTrendChart({
  data,
  showTitle = true,
  actions,
  loading = false,
  emptyMessage = "No historical ranking data is available for this period.",
}: ProductivityTrendChartProps) {
  const gradientId = `productivityFill-${useId().replace(/:/g, "")}`;

  const latestPoint = data.length ? data[data.length - 1] : null;

  return (
    <Paper
      elevation={0}
      sx={{
        ...panelSx,
        p: { xs: 1.25, md: 1.5 },
        height: "265px",
        minHeight: "265px",
        boxSizing: "border-box",
        minWidth: 0,
      }}
    >
      {/* HEADER */}
      {(showTitle || actions) && (
        <Stack
          direction="row"
          spacing={1}
          sx={{
            mb: 0.75,
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
          }}
        >
          {showTitle && (
            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
              <Typography
                sx={{
                  fontSize: 19,
                  lineHeight: 1,
                }}
              >
                📈
              </Typography>

              <Typography
                sx={{
                  fontWeight: 800,
                  fontSize: 17,
                  color: "#FFFFFF",
                  letterSpacing: "-0.2px",
                }}
              >
                Productivity Trend
              </Typography>
            </Stack>
          )}

          {actions}
        </Stack>
      )}

      {/* LOADING */}
      {loading ? (
        <Box
          sx={{
            minHeight: 180,
            display: "grid",
            placeItems: "center",
          }}
        >
          <CircularProgress
            size={30}
            sx={{ color: "#35CAFF" }}
          />
        </Box>
      ) : data.length ? (
        <Box
          sx={{
            height: { xs: 180, md: 180 },
            width: "100%",
            minWidth: 0,
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{
                top: 23,
                right: 12,
                left: -12,
                bottom: 0,
              }}
            >
              <defs>
                {/* BLUE AREA GRADIENT */}
                <linearGradient
                  id={gradientId}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#13BAFF"
                    stopOpacity={0.52}
                  />

                  <stop
                    offset="45%"
                    stopColor="#0798ED"
                    stopOpacity={0.25}
                  />

                  <stop
                    offset="100%"
                    stopColor="#0875C9"
                    stopOpacity={0.025}
                  />
                </linearGradient>
              </defs>

              {/* GRID */}
              <CartesianGrid
                stroke="rgba(125,180,255,.23)"
                vertical
                horizontal
                strokeDasharray="0"
              />

              {/* X AXIS */}
              <XAxis
                dataKey="date"
                interval="preserveStartEnd"
                tick={{
                  fill: "#D9E9FF",
                  fontSize: 11,
                  fontWeight: 600,
                }}
                axisLine={{
                  stroke: "#4778AD",
                  strokeWidth: 1,
                }}
                tickLine={false}
                tickMargin={7}
              />

              {/* Y AXIS */}
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(value) => `${value}%`}
                tick={{
                  fill: "#D9E9FF",
                  fontSize: 11,
                  fontWeight: 600,
                }}
                axisLine={false}
                tickLine={false}
                width={43}
              />

              {/* TOOLTIP */}
              <Tooltip
                cursor={{
                  stroke: "rgba(120,190,255,.35)",
                  strokeWidth: 1,
                }}
                contentStyle={{
                  background: "#071A42",
                  border: "1px solid #299CFF",
                  borderRadius: 9,
                  color: "#FFFFFF",
                  boxShadow: "0 0 12px rgba(0,132,255,.2)",
                }}
                labelStyle={{
                  color: "#B9D8FF",
                  fontWeight: 700,
                  marginBottom: 4,
                }}
                itemStyle={{
                  color: "#FFFFFF",
                  fontWeight: 700,
                }}
                formatter={(value) => [
                  `${Number(value).toFixed(1)}%`,
                  "Productivity",
                ]}
              />

              {/* PRODUCTIVITY AREA */}
              <Area
                type="monotone"
                dataKey="productivity"
                stroke="#35CAFF"
                strokeWidth={3}
                fill={`url(#${gradientId})`}
                activeDot={{
                  r: 7,
                  fill: "#FFE16B",
                  stroke: "#FFFFFF",
                  strokeWidth: 2,
                }}
                dot={{
                  r: 4.5,
                  fill: "#25C7FF",
                  stroke: "#FFFFFF",
                  strokeWidth: 1.5,
                }}
                isAnimationActive
                animationDuration={900}
              >
                <LabelList
                  dataKey="productivity"
                  position="top"
                  offset={9}
                  formatter={(value) =>
                    `${Number(value).toFixed(1)}%`
                  }
                  fill="#F0F8FF"
                  fontSize={11}
                  fontWeight={800}
                />
              </Area>

              {/* GOLD HIGHLIGHT FOR LATEST VALUE */}
              {latestPoint && (
                <ReferenceDot
                  x={latestPoint.date}
                  y={latestPoint.productivity}
                  r={6}
                  fill="#FFE16B"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </Box>
      ) : (
        <Box
          sx={{
            minHeight: 180,
            display: "grid",
            placeItems: "center",
            px: 2,
          }}
        >
          <Typography
            sx={{
              color: "#B9CCE8",
              textAlign: "center",
              fontSize: 13,
            }}
          >
            {emptyMessage}
          </Typography>
        </Box>
      )}
    </Paper>
  );
}

// ======================================================
// WORK TYPE DISTRIBUTION
// ======================================================

const pieColors = [
  "#13B9F4",
  "#42DC58",
  "#FF9E00",
  "#A43BEA",
];

interface WorkTypeDistributionChartProps {
  data: WorkTypePerformance[];
}

export function WorkTypeDistributionChart({
  data,
}: WorkTypeDistributionChartProps) {
  const total = data.reduce(
    (sum, item) => sum + Math.max(0, Number(item.actual) || 0),
    0,
  );

  return (
    <Paper
      elevation={0}
      sx={{
        ...panelSx,
        p: { xs: 1.25, md: 1.5 },
        height: "100%",
        minWidth: 0,
      }}
    >
      {/* HEADER */}
      <Stack
        direction="row"
        spacing={0.75}
        sx={{
          mb: 1.25,
          alignItems: "center",
        }}
      >
        <DonutLargeRoundedIcon
          sx={{
            color: "#FFDF55",
            fontSize: 22,
          }}
        />

        <Typography
          sx={{
            fontWeight: 800,
            fontSize: 17,
            color: "#FFFFFF",
            letterSpacing: "-0.2px",
          }}
        >
          Work Type Distribution
        </Typography>
      </Stack>

      {data.length === 0 || total <= 0 ? (
        <Box
          sx={{
            minHeight: 190,
            display: "grid",
            placeItems: "center",
          }}
        >
          <Typography
            sx={{
              color: "#B9CCE8",
              fontSize: 13,
              textAlign: "center",
            }}
          >
            No work-type production data available.
          </Typography>
        </Box>
      ) : (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          sx={{
            alignItems: "center",
            height: { xs: "auto", sm: 165 },
          }}
        >
          {/* DONUT CHART */}
          <Box
            sx={{
              width: { xs: "100%", sm: "55%" },
              height: 165,
              minWidth: 0,
              position: "relative",
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="actual"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={2}
                  stroke="none"
                  cornerRadius={2}
                  isAnimationActive
                  animationDuration={900}
                >
                  {data.map((item, index) => (
                    <Cell
                      key={item.name}
                      fill={pieColors[index % pieColors.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  contentStyle={{
                    background: "#071A42",
                    border: "1px solid #299CFF",
                    borderRadius: 9,
                    color: "#FFFFFF",
                  }}
                  formatter={(value, name) => [
                    Number(value).toLocaleString("en-IN", {
                      maximumFractionDigits: 1,
                    }),
                    name,
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* CENTRE LABEL */}
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                pointerEvents: "none",
              }}
            >
              <Typography
                sx={{
                  fontSize: 25,
                  fontWeight: 900,
                  lineHeight: 1.1,
                  color: "#FFFFFF",
                  textShadow: "0 2px 8px rgba(0,0,0,.4)",
                }}
              >
                100%
              </Typography>

              <Typography
                sx={{
                  fontSize: 12,
                  color: "#C5D8F5",
                  fontWeight: 500,
                }}
              >
                Total
              </Typography>
            </Box>
          </Box>

          {/* LEGEND */}
          <Stack
            spacing={1.4}
            sx={{
              flex: 1,
              width: "100%",
              minWidth: 0,
            }}
          >
            {data.map((item, index) => {
              const share = (item.actual / total) * 100;

              return (
                <Stack
                  key={item.name}
                  direction="row"
                  spacing={1}
                  sx={{
                    alignItems: "center",
                    minWidth: 0,
                  }}
                >
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      bgcolor:
                        pieColors[index % pieColors.length],
                      flexShrink: 0,
                      boxShadow: `0 0 7px ${pieColors[index % pieColors.length]}88`,
                    }}
                  />

                  <Typography
                    noWrap
                    sx={{
                      flex: 1,
                      fontSize: 12.5,
                      fontWeight: 500,
                      color: "#E5F0FF",
                    }}
                  >
                    {item.name.toLowerCase()}
                  </Typography>

                  <Typography
                    sx={{
                      fontSize: 12.5,
                      fontWeight: 800,
                      color: "#FFFFFF",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {share.toFixed(1)}%
                  </Typography>
                </Stack>
              );
            })}
          </Stack>
        </Stack>
      )}
    </Paper>
  );
}
