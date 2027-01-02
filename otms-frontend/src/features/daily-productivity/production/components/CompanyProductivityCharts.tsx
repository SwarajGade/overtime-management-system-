
import ShowChartRoundedIcon from "@mui/icons-material/ShowChartRounded";
import DonutLargeRoundedIcon from "@mui/icons-material/DonutLargeRounded";
import {
  Box,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useId } from "react";
import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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
  boxSizing: "border-box",
  background:
    "linear-gradient(145deg, #071A42 0%, #061332 55%, #04112D 100%)",
  border: "1px solid rgba(48,150,255,.78)",
  boxShadow: `
    0 0 8px rgba(0,132,255,.20),
    0 0 18px rgba(0,132,255,.12),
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
  const uniqueId = useId().replace(/:/g, "");
  const gradientId = `productivityFill-${uniqueId}`;
  const latestValueGradientId = `latestValueGradient-${uniqueId}`;
  const latestIndex = data.length - 1;

  return (
    <Paper
      elevation={0}
      sx={{
        ...panelSx,
        p: { xs: 1.25, md: 1.5 },
        height: "255px",
        minHeight: "255px",
        minWidth: 0,
      }}
    >
      {(showTitle || actions) && (
        <Stack
          direction="row"
          spacing={1}
          sx={{
            mb: 0.5,
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "nowrap",
            minHeight: 25,
          }}
        >
          {showTitle && (
            <Stack
              direction="row"
              spacing={0.75}
              sx={{
                alignItems: "center",
                minWidth: 0,
              }}
            >
              <ShowChartRoundedIcon
                sx={{
                  color: "#FFDF55",
                  fontSize: 23,
                  filter:
                    "drop-shadow(0 0 5px rgba(255,190,40,.5))",
                }}
              />

              <Typography
                sx={{
                  fontWeight: 800,
                  fontSize: 17,
                  color: "#FFFFFF",
                  letterSpacing: "-0.2px",
                  whiteSpace: "nowrap",
                }}
              >
                Productivity Trend
              </Typography>
            </Stack>
          )}

          {actions}
        </Stack>
      )}

      {loading ? (
        <Box
          sx={{
            height: 205,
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
            height: 205,
            width: "100%",
            minWidth: 0,
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{
                top: 35,
                right: 12,
                left: -8,
                bottom: 2,
              }}
            >
              <defs>
                <linearGradient
                  id={gradientId}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#18C5FF"
                    stopOpacity={0.48}
                  />
                  <stop
                    offset="55%"
                    stopColor="#078DE0"
                    stopOpacity={0.25}
                  />
                  <stop
                    offset="100%"
                    stopColor="#0875C9"
                    stopOpacity={0.04}
                  />
                </linearGradient>

                <linearGradient
                  id={latestValueGradientId}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#FFF5A8"
                  />
                  <stop
                    offset="55%"
                    stopColor="#FFD84D"
                  />
                  <stop
                    offset="100%"
                    stopColor="#EBAA19"
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="rgba(91,165,255,.28)"
                vertical
                horizontal
                strokeWidth={1}
                strokeDasharray="0"
              />

              <XAxis
                dataKey="date"
                interval="preserveStartEnd"
                tick={{
                  fill: "#E1EDFF",
                  fontSize: 11,
                  fontWeight: 700,
                }}
                axisLine={{
                  stroke: "rgba(87,151,220,.65)",
                  strokeWidth: 1,
                }}
                tickLine={false}
                tickMargin={8}
                minTickGap={8}
              />

              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(value) => `${value}%`}
                tick={{
                  fill: "#EAF4FF",
                  fontSize: 11,
                  fontWeight: 700,
                }}
                axisLine={false}
                tickLine={false}
                width={48}
                tickMargin={5}
              />

              <Tooltip
                cursor={{
                  stroke: "rgba(120,190,255,.4)",
                  strokeWidth: 1,
                  strokeDasharray: "4 4",
                }}
                contentStyle={{
                  background:
                    "linear-gradient(145deg,#0B2450,#06132F)",
                  border: "1px solid #299CFF",
                  borderRadius: 10,
                  color: "#FFFFFF",
                  boxShadow: "0 0 15px rgba(0,132,255,.3)",
                  padding: "9px 12px",
                }}
                labelStyle={{
                  color: "#B9D8FF",
                  fontWeight: 800,
                  marginBottom: 5,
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

              <Area
                type="monotone"
                dataKey="productivity"
                stroke="#25C8FF"
                strokeWidth={3.2}
                fill={`url(#${gradientId})`}
                dot={(props: any) => {
                  const { cx, cy, index, payload } = props;

                  if (
                    typeof cx !== "number" ||
                    typeof cy !== "number"
                  ) {
                    return null;
                  }

                  const pointValue = Number(
                    payload?.productivity,
                  );

                  if (!Number.isFinite(pointValue)) {
                    return null;
                  }

                  const isLatest = index === latestIndex;
                  const formattedValue =
                    `${pointValue.toFixed(1)}%`;

                  if (isLatest) {
                    const badgeWidth = 68;
                    const badgeHeight = 25;
                    const badgeX = cx - badgeWidth - 5;
                    const badgeY = cy - 35;

                    return (
                      <g key={`latest-point-${index}`}>
                        <rect
                          x={badgeX}
                          y={badgeY}
                          width={badgeWidth}
                          height={badgeHeight}
                          rx={9}
                          fill={`url(#${latestValueGradientId})`}
                          stroke="#FFF2A5"
                          strokeWidth={1.3}
                          style={{
                            filter:
                              "drop-shadow(0 0 7px rgba(255,205,55,.85))",
                          }}
                        />

                        <text
                          x={badgeX + badgeWidth / 2}
                          y={badgeY + 17}
                          textAnchor="middle"
                          fill="#17213A"
                          fontSize={12}
                          fontWeight={900}
                        >
                          {formattedValue}
                        </text>

                        <circle
                          cx={cx}
                          cy={cy}
                          r={11}
                          fill="rgba(255,216,77,.20)"
                        />

                        <circle
                          cx={cx}
                          cy={cy}
                          r={5.5}
                          fill="#FFD84D"
                          stroke="#FFFFFF"
                          strokeWidth={2}
                        />
                      </g>
                    );
                  }

                  return (
                    <g key={`trend-point-${index}`}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={4.5}
                        fill="#25C8FF"
                        stroke="#FFFFFF"
                        strokeWidth={1.5}
                      />

                      <text
                        x={cx + (index === 0 ? 12 : 0)}
                        y={cy - 12}
                        textAnchor="middle"
                        fill="#F0F8FF"
                        fontSize={11}
                        fontWeight={800}
                      >
                        {formattedValue}
                      </text>
                    </g>
                  );
                }}
                activeDot={{
                  r: 7,
                  fill: "#FFE16B",
                  stroke: "#FFFFFF",
                  strokeWidth: 2,
                }}
                isAnimationActive
                animationDuration={900}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Box>
      ) : (
        <Box
          sx={{
            height: 205,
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
    (sum, item) =>
      sum + Math.max(0, Number(item.actual) || 0),
    0,
  );

  return (
    <Paper
      elevation={0}
      sx={{
        ...panelSx,
        p: 1.25,
        height: 230,
        minHeight: 230,
        maxHeight: 230,
        minWidth: 0,
        boxSizing: "border-box",

        background:
          "linear-gradient(145deg, #09275B 0%, #061B42 55%, #03102B 100%)",

        border: "1px solid rgba(48, 174, 255, 0.95)",

        boxShadow: `
      0 0 8px rgba(0, 145, 255, 0.35),
      0 0 18px rgba(0, 120, 255, 0.18),
      inset 0 0 18px rgba(30, 135, 255, 0.12)
    `,
      }}
    >
      <Stack
        direction="row"
        spacing={0.75}
        sx={{
          mb: 0.75,
          alignItems: "center",
        }}
      >
        <DonutLargeRoundedIcon
          sx={{
            color: "#FFD84D",
            fontSize: 23,
            filter: "drop-shadow(0 0 6px rgba(255, 216, 77, 0.8))",
          }}
        />

        <Typography
          sx={{
            fontWeight: 900,
            fontSize: 16,
            color: "#FFFFFF",
            letterSpacing: "-0.2px",
            textShadow: "0 0 5px rgba(80, 170, 255, 0.25)",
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
                      fill={
                        pieColors[index % pieColors.length]
                      }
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
              const color =
                pieColors[index % pieColors.length];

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
                      bgcolor: color,
                      flexShrink: 0,
                      boxShadow: `0 0 7px ${color}88`,
                    }}
                  />

                  <Typography
                    noWrap
                    sx={{
                      flex: 1,
                      fontSize: 12.5,
                      fontWeight: 600,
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
