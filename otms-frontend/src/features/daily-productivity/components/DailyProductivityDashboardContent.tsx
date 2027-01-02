
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DonutLargeRoundedIcon from "@mui/icons-material/DonutLargeRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import LightbulbRoundedIcon from "@mui/icons-material/LightbulbRounded";
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { getErrorMessage } from "../../../utils/errorUtils";
import TopPerformerPodium from "../../daily-productivity/components/top-performers/TopPerformerPodium";
import { useProductivityWorkTypes } from "../hooks/useProductivityWorkTypes";
import {
  DASHBOARD_MOCK_DATA,
  type DashboardMockEmployee,
} from "../mocks/dashboardMockData";
import {
  ProductivityTrendChart,
  WorkTypeDistributionChart,
} from "../production/components/CompanyProductivityCharts";
import type {
  ProductivityTrendPoint,
  WorkTypePerformance,
} from "../production/types/companyProductivity.types";
import { getProductivityRanking } from "../ranking/api/productivityRankingApi";
import type { ProductionRankRow } from "../ranking/types/productivityRanking.types";
import DashboardKpiCards from "./kpi/DashboardKpiCards";

type TrendPeriod = "7 Days" | "30 Days" | "Custom";
type DashboardEmployee = ProductionRankRow & {
  avatarUrl?: string | null;
};

// Shared dashboard panel styling.
// Keep this consistent with CompanyProductivityCharts.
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

function shiftDate(date: string, offset: number) {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + offset));

  return `${shifted.getUTCFullYear()}-${String(
    shifted.getUTCMonth() + 1,
  ).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}

function dateRange(start: string, end: string): string[] {
  if (!start || !end || start > end) return [];

  const dayCount =
    Math.floor(
      (Date.parse(`${end}T00:00:00Z`) -
        Date.parse(`${start}T00:00:00Z`)) /
      86_400_000,
    ) + 1;

  if (!Number.isFinite(dayCount) || dayCount < 1 || dayCount > 31) {
    return [];
  }

  return Array.from({ length: dayCount }, (_, index) =>
    shiftDate(start, index),
  );
}

function averageProductivity(rows: ProductionRankRow[]) {
  if (!rows.length) return null;

  const total = rows.reduce(
    (sum, row) =>
      sum + (Number(row.productivityPercentage) || 0),
    0,
  );

  return total / rows.length;
}

function trendSummary(
  current: number | null,
  previous: number | null,
) {
  if (
    current === null ||
    previous === null ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous)
  ) {
    return null;
  }

  const change = current - previous;

  return {
    text: `${change > 0 ? "+" : ""}${change.toFixed(1)}%`,
    positive: change >= 0,
  };
}

function numberText(value: number | null | undefined) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 1,
  });
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

// ======================================================
// LIVE RANKINGS
// ======================================================

function LiveRankings({
  rows,
  loading,
  cellSelected,
}: {
  rows: DashboardEmployee[];
  loading: boolean;
  cellSelected: boolean;
}) {
  const rankColors = [
    "#FFD34E",
    "#C6D8EC",
    "#D99A54",
    "#42B9EF",
    "#44D568",
    "#AE58DF",
  ];

  return (
    <Paper
      elevation={0}
      sx={{
        ...panelSx,
        p: 1.5,
        minWidth: 0,
        height: "100%",
        minHeight: 265,
      }}
    >
      <Stack
        direction="row"
        sx={{
          mb: 1,
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          flexWrap: "wrap",
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            gap: 0.75,
          }}
        >
          <EmojiEventsRoundedIcon
            sx={{
              color: "#FFDF55",
              fontSize: 22,
              filter: "drop-shadow(0 0 5px rgba(255,190,40,.5))",
            }}
          />

          <Typography
            sx={{
              color: "#FFFFFF",
              fontWeight: 900,
              fontSize: 15,
            }}
          >
            Live Rankings
          </Typography>
        </Stack>

        {cellSelected && (
          <Typography
            sx={{
              fontSize: 10.5,
              color: loading ? "#8EC8FF" : "#62EF78",
              whiteSpace: "nowrap",
              fontWeight: 700,
            }}
          >
            ● {loading ? "Updating" : "Live Updated"}
          </Typography>
        )}
      </Stack>

      {loading && !rows.length ? (
        <Box
          sx={{
            py: 4,
            display: "grid",
            placeItems: "center",
          }}
        >
          <CircularProgress
            size={26}
            sx={{ color: "#35CAFF" }}
          />
        </Box>
      ) : rows.length ? (
        <Box
          sx={{
            overflowX: "auto",
            width: "100%",
            "&::-webkit-scrollbar": {
              height: 5,
            },
            "&::-webkit-scrollbar-thumb": {
              background: "rgba(75,155,235,.5)",
              borderRadius: 5,
            },
          }}
        >
          <Table
            size="small"
            sx={{
              minWidth: 440,
              borderCollapse: "separate",
              borderSpacing: "0 3px",

              "& th": {
                color: "#EAF4FF",
                borderColor: "rgba(90,151,220,.3)",
                fontSize: 11,
                fontWeight: 800,
                py: 0.65,
                px: 0.85,
                whiteSpace: "nowrap",
              },

              "& td": {
                color: "#FFFFFF",
                borderBottom: "1px solid rgba(90,151,220,.18)",
                py: 0.55,
                px: 0.85,
                background: "transparent",
              },
            }}
          >
            <TableHead>
              <TableRow
                sx={{
                  "& .MuiTableCell-root": {
                    background:
                      "linear-gradient(180deg, #15366C 0%, #0B2450 100%)",
                    color: "#EAF4FF",
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: "0.2px",
                    borderTop: "1px solid rgba(65,160,255,.3)",
                    borderBottom: "1px solid rgba(65,160,255,.55)",
                  },
                }}
              >
                <TableCell sx={{ width: 34 }}>#</TableCell>
                <TableCell>Employee</TableCell>
                <TableCell>Productivity</TableCell>
                <TableCell align="right">
                  Productivity %
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {rows.slice(0, 6).map((person, index) => (
                <TableRow
                  key={person.mainKarigerId}
                  sx={{
                    background:
                      index === 0
                        ? "linear-gradient(90deg, rgba(255,196,48,.25), rgba(255,196,48,.10))"
                        : "rgba(9,35,76,.42)",

                    "& td": {
                      background: "transparent",
                    },

                    "&:hover": {
                      background: "rgba(38,117,197,.22)",
                    },

                    "&:first-of-type td:first-of-type": {
                      borderTopLeftRadius: 7,
                      borderBottomLeftRadius: 7,
                    },

                    "&:last-child td:last-child": {
                      borderTopRightRadius: 7,
                      borderBottomRightRadius: 7,
                    },
                  }}
                >
                  <TableCell sx={{ width: 34 }}>
                    <Typography
                      sx={{
                        color: rankColors[index],
                        fontWeight: 900,
                        fontSize: 13,
                      }}
                    >
                      {index === 0
                        ? "♛"
                        : person.rank ?? index + 1}
                    </Typography>
                  </TableCell>

                  <TableCell sx={{ minWidth: 135 }}>
                    <Stack
                      direction="row"
                      spacing={0.75}
                      sx={{
                        alignItems: "center",
                        minWidth: 0,
                      }}
                    >
                      <Avatar
                        src={person.avatarUrl ?? undefined}
                        alt={person.fullName}
                        sx={{
                          width: 27,
                          height: 27,
                          fontSize: 10,
                          fontWeight: 800,
                          bgcolor: "#236B9C",
                          border: "1px solid rgba(180,225,255,.55)",
                          boxShadow:
                            "0 0 6px rgba(53,197,255,.25)",
                        }}
                      >
                        {initials(person.fullName)}
                      </Avatar>

                      <Typography
                        noWrap
                        title={person.fullName}
                        sx={{
                          color: "#F4F8FF",
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {person.fullName}
                      </Typography>
                    </Stack>
                  </TableCell>

                  <TableCell sx={{ minWidth: 105 }}>
                    <LinearProgress
                      variant="determinate"
                      value={Math.max(
                        0,
                        Math.min(
                          100,
                          Number(person.productivityPercentage) || 0,
                        ),
                      )}
                      sx={{
                        height: 10,
                        borderRadius: 10,
                        bgcolor: "#102A50",
                        border: "1px solid #315783",
                        overflow: "hidden",

                        "& .MuiLinearProgress-bar": {
                          borderRadius: 10,
                          background: rankColors[index],
                          boxShadow: `0 0 7px ${rankColors[index]}88`,
                        },
                      }}
                    />
                  </TableCell>

                  <TableCell
                    align="right"
                    sx={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: "#FFFFFF",
                      fontVariantNumeric: "tabular-nums",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {numberText(person.productivityPercentage)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      ) : (
        <Typography
          sx={{
            py: 4,
            color: "#B9CCE8",
            textAlign: "center",
            fontSize: 13,
          }}
        >
          {cellSelected
            ? "No production imported for this cell and date."
            : "Select a cell to view live rankings."}
        </Typography>
      )}
    </Paper>
  );
}

// ======================================================
// QUICK INSIGHTS
// ======================================================

function QuickInsights({
  rows,
  average,
  totalProduction,
  cellSelected,
  targetAchievement,
}: {
  rows: DashboardEmployee[];
  average: number | null;
  totalProduction: number;
  cellSelected: boolean;
  targetAchievement?: number | null;
}) {
  const topPerson = rows[0];

  return (
    <Paper
      elevation={0}
      sx={{
        ...panelSx,
        p: 1.5,
        minWidth: 0,
        height: "100%",
        minHeight: 265,
      }}
    >
      <Stack
        direction="row"
        spacing={0.75}
        sx={{
          mb: 1.5,
          alignItems: "center",
        }}
      >
        <LightbulbRoundedIcon
          sx={{
            color: "#FFDF55",
            fontSize: 22,
            filter: "drop-shadow(0 0 5px rgba(255,205,55,.4))",
          }}
        />

        <Typography
          sx={{
            color: "#FFFFFF",
            fontWeight: 900,
            fontSize: 17,
          }}
        >
          Quick Insights
        </Typography>
      </Stack>

      <Stack spacing={1}>
        {topPerson ? (
          <Insight
            text={`${topPerson.fullName} is leading with ${numberText(
              topPerson.productivityPercentage,
            )}% productivity.`}
          />
        ) : (
          <Typography
            sx={{
              color: "#B9CCE8",
              fontSize: 12.5,
            }}
          >
            {cellSelected
              ? "No leading performer is available for this date."
              : "Select a cell to load productivity insights."}
          </Typography>
        )}

        {average !== null && (
          <Insight
            text={`Overall productivity is ${average.toFixed(
              1,
            )}% across ${rows.length} ranked employees.`}
          />
        )}

        {targetAchievement !== undefined &&
          targetAchievement !== null ? (
          <Insight
            text={`Target achieved at ${numberText(
              targetAchievement,
            )}%.`}
          />
        ) : (
          rows.length > 0 && (
            <Insight
              text={`Recorded production totals ${numberText(
                totalProduction,
              )} for this cell and date.`}
            />
          )
        )}
      </Stack>
    </Paper>
  );
}

function Insight({ text }: { text: string }) {
  return (
    <Stack
      direction="row"
      spacing={0.9}
      sx={{
        alignItems: "flex-start",
        p: 0.9,
        borderRadius: 1.5,
        border: "1px solid rgba(76,157,235,.25)",
        background:
          "linear-gradient(110deg, rgba(14,49,94,.72), rgba(7,28,62,.65))",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,.035)",
      }}
    >
      <CheckCircleRoundedIcon
        sx={{
          color: "#4EE878",
          fontSize: 19,
          mt: 0.1,
          flexShrink: 0,
          filter: "drop-shadow(0 0 4px rgba(78,232,120,.4))",
        }}
      />

      <Typography
        sx={{
          color: "#EAF3FF",
          fontSize: 12.5,
          lineHeight: 1.4,
          fontWeight: 500,
        }}
      >
        {text}
      </Typography>
    </Stack>
  );
}

// ======================================================
// MAIN DASHBOARD CONTENT
// ======================================================

export default function DailyProductivityDashboardContent({
  cellId,
  selectedDate,
  today,
}: {
  cellId: number | null;
  selectedDate: string;
  today: string;
}) {
  const useMockData = true;

  const [period, setPeriod] = useState<TrendPeriod>("7 Days");
  const [customFromDate, setCustomFromDate] = useState(() =>
    shiftDate(today, -6),
  );
  const [customToDate, setCustomToDate] = useState(today);

  const validDate =
    Boolean(selectedDate) && selectedDate <= today;

  const customDates = useMemo(
    () => dateRange(customFromDate, customToDate),
    [customFromDate, customToDate],
  );

  const customRangeValid =
    customDates.length > 0 && customToDate <= today;

  const rankingQuery = useQuery({
    queryKey: [
      "daily-productivity",
      "dashboard-ranking",
      cellId,
      selectedDate,
    ],
    enabled: !useMockData && cellId !== null && validDate,
    queryFn: ({ signal }) => {
      if (cellId === null) throw new Error("Select a cell.");

      return getProductivityRanking(
        cellId,
        selectedDate,
        selectedDate,
        null,
        signal,
      );
    },
    refetchInterval:
      !useMockData && cellId !== null && validDate
        ? 15_000
        : false,
    refetchOnWindowFocus: true,
  });

  const workTypesQuery = useProductivityWorkTypes(
    true,
    !useMockData,
  );

  const workTypes = (workTypesQuery.data ?? []).filter(
    (item) => item.active,
  );

  const trendDates = useMemo(() => {
    if ((!useMockData && cellId === null) || !validDate) {
      return [];
    }

    if (period === "Custom") {
      return customRangeValid ? customDates : [];
    }

    const days = period === "30 Days" ? 30 : 7;

    return Array.from({ length: days }, (_, index) =>
      shiftDate(selectedDate, index - days + 1),
    );
  }, [
    cellId,
    customDates,
    customRangeValid,
    period,
    selectedDate,
    useMockData,
    validDate,
  ]);

  const trendQueryDates = useMemo(
    () => trendDates.filter((day) => day !== selectedDate),
    [selectedDate, trendDates],
  );

  const trendQueries = useQueries({
    queries: trendQueryDates.map((day) => ({
      queryKey: [
        "daily-productivity",
        "dashboard-trend",
        cellId,
        day,
      ],
      enabled: !useMockData && cellId !== null,
      queryFn: ({ signal }: { signal: AbortSignal }) => {
        if (cellId === null) throw new Error("Select a cell.");

        return getProductivityRanking(
          cellId,
          day,
          day,
          null,
          signal,
        );
      },
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    })),
  });

  const workTypeQueries = useQueries({
    queries: workTypes.map((workType) => ({
      queryKey: [
        "daily-productivity",
        "dashboard-work-type",
        cellId,
        selectedDate,
        workType.id,
      ],
      enabled:
        !useMockData && cellId !== null && validDate,
      queryFn: ({ signal }: { signal: AbortSignal }) => {
        if (cellId === null) throw new Error("Select a cell.");

        return getProductivityRanking(
          cellId,
          selectedDate,
          selectedDate,
          workType.id,
          signal,
        );
      },
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    })),
  });

  const rows: DashboardEmployee[] = useMockData
    ? (DASHBOARD_MOCK_DATA.employees as DashboardMockEmployee[])
    : rankingQuery.data?.rows ?? [];

  const topProductivity = rows.length
    ? Math.max(
      ...rows.map(
        (row) => Number(row.productivityPercentage) || 0,
      ),
    )
    : null;

  const average = averageProductivity(rows);

  const totalProduction = rows.reduce(
    (sum, row) =>
      sum + (Number(row.totalProduction) || 0),
    0,
  );

  const priorDayIndex = trendQueryDates.indexOf(
    shiftDate(selectedDate, -1),
  );

  const priorDayRows =
    priorDayIndex >= 0
      ? trendQueries[priorDayIndex]?.data?.rows ?? []
      : [];

  const priorDayTopProductivity = priorDayRows.length
    ? Math.max(
      ...priorDayRows.map(
        (row) => Number(row.productivityPercentage) || 0,
      ),
    )
    : null;

  const priorDayAverage = averageProductivity(priorDayRows);

  const topProductivityTrend = trendSummary(
    topProductivity,
    priorDayTopProductivity,
  );

  const averageProductivityTrend = trendSummary(
    average,
    priorDayAverage,
  );

  const liveTrend: ProductivityTrendPoint[] =
    trendDates.flatMap((day) => {
      const queryIndex = trendQueryDates.indexOf(day);

      const result =
        day === selectedDate
          ? rankingQuery.data
          : queryIndex >= 0
            ? trendQueries[queryIndex]?.data
            : undefined;

      const value = result
        ? averageProductivity(result.rows)
        : null;

      return value === null
        ? []
        : [
          {
            date: new Date(
              `${day}T12:00:00Z`,
            )
              .toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "2-digit",
              })
              .replaceAll("/", "-"),
            productivity: value,
          },
        ];
    });

  const mockTrend = useMemo(() => {
    if (period === "7 Days") {
      return DASHBOARD_MOCK_DATA.trend;
    }

    const dates =
      period === "Custom" ? customDates : trendDates;

    if (!dates.length) return [];

    return dates.map((day, index) => {
      const progress =
        dates.length === 1
          ? 1
          : index / (dates.length - 1);

      const value =
        index === dates.length - 1
          ? 98.5
          : Math.max(
            45,
            Math.min(
              95,
              52 +
              progress * 39 +
              Math.sin(index * 0.7) * 3,
            ),
          );

      return {
        date: new Date(`${day}T12:00:00Z`)
          .toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "2-digit",
          })
          .replaceAll("/", "-"),
        productivity: Number(value.toFixed(1)),
      };
    });
  }, [customDates, period, trendDates]);

  const trend = useMockData ? mockTrend : liveTrend;

  const liveDistribution: WorkTypePerformance[] =
    workTypes.flatMap((workType, index) => {
      const result = workTypeQueries[index]?.data;

      if (!result) return [];

      const actual = result.rows.reduce(
        (sum, row) =>
          sum + (Number(row.totalProduction) || 0),
        0,
      );

      return actual > 0
        ? [
          {
            name: workType.name,
            actual,
            target: workType.target,
            productivity:
              averageProductivity(result.rows) ?? 0,
          },
        ]
        : [];
    });

  const distribution = useMockData
    ? DASHBOARD_MOCK_DATA.workTypes
    : liveDistribution;

  const trendLoading =
    !useMockData &&
    cellId !== null &&
    (rankingQuery.isPending ||
      trendQueries.some((item) => item.isPending));

  const workTypeLoading =
    !useMockData &&
    (workTypesQuery.isPending ||
      (cellId !== null &&
        workTypeQueries.some((item) => item.isPending)));

  const trendError = trendQueries.find(
    (item) => item.isError,
  )?.error;

  const workTypeError = workTypeQueries.find(
    (item) => item.isError,
  )?.error;

  const periodActions = (
    <Stack direction="row" spacing={0.5}>
      {(["7 Days", "30 Days", "Custom"] as const).map(
        (item) => (
          <Button
            key={item}
            size="small"
            onClick={() => {
              if (item === "Custom") {
                setCustomFromDate(
                  shiftDate(selectedDate || today, -6),
                );
                setCustomToDate(selectedDate || today);
              }

              setPeriod(item);
            }}
            variant={
              period === item ? "contained" : "outlined"
            }
            sx={{
              minWidth: 0,
              px: 1.1,
              py: 0.25,
              borderRadius: 5,
              fontSize: 10.5,
              fontWeight: 800,
              color: "#FFFFFF",
              borderColor: "#4D83BD",
              bgcolor:
                period === item
                  ? "#0879DF"
                  : "rgba(5,20,48,.65)",
              whiteSpace: "nowrap",
              "&:hover": {
                bgcolor:
                  period === item
                    ? "#168BFA"
                    : "rgba(35,91,155,.4)",
                borderColor: "#55B8FF",
              },
            }}
          >
            {item}
          </Button>
        ),
      )}
    </Stack>
  );

  return (
    <Box
      sx={{
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        px: { xs: 0.5, md: 0.75 },
        pt: "4px",
        pb: { xs: 1, md: 1.5 },
        color: "#F5F8FF",
      }}
    >
      {rankingQuery.isError && (
        <Alert
          severity="error"
          sx={{ mb: 1.5 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => void rankingQuery.refetch()}
            >
              Retry
            </Button>
          }
        >
          {getErrorMessage(rankingQuery.error)}
        </Alert>
      )}

      {workTypesQuery.isError && (
        <Alert
          severity="error"
          sx={{ mb: 1.5 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => void workTypesQuery.refetch()}
            >
              Retry
            </Button>
          }
        >
          {getErrorMessage(workTypesQuery.error)}
        </Alert>
      )}

      <Stack spacing={0.5}>
        <DashboardKpiCards
          idleValue={
            useMockData
              ? DASHBOARD_MOCK_DATA.kpis[0].displayValue
              : "—"
          }
          topProductivityValue={
            useMockData
              ? DASHBOARD_MOCK_DATA.kpis[1].displayValue
              : topProductivity === null
                ? "—"
                : `${topProductivity.toFixed(1)}%`
          }
          averageProductivityValue={
            useMockData
              ? DASHBOARD_MOCK_DATA.kpis[2].displayValue
              : average === null
                ? "—"
                : `${average.toFixed(1)}%`
          }
          targetAchievementValue={
            useMockData
              ? DASHBOARD_MOCK_DATA.kpis[3].displayValue
              : "—"
          }
          idleTrend={
            useMockData
              ? {
                text: DASHBOARD_MOCK_DATA.kpis[0].trendValue,
                positive: false,
              }
              : null
          }
          topProductivityTrend={
            useMockData
              ? {
                text: DASHBOARD_MOCK_DATA.kpis[1].trendValue,
                positive: true,
              }
              : topProductivityTrend
          }
          averageProductivityTrend={
            useMockData
              ? {
                text: DASHBOARD_MOCK_DATA.kpis[2].trendValue,
                positive: true,
              }
              : averageProductivityTrend
          }
          targetAchievementTrend={
            useMockData
              ? {
                text: DASHBOARD_MOCK_DATA.kpis[3].trendValue,
                positive: true,
              }
              : null
          }
        />

        {/* TOP ROW */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              lg: "minmax(0, .95fr) minmax(0, 1.05fr)",
            },
            gap: 1.5,
            alignItems: "stretch",
            minHeight: { lg: 265 },
          }}
        >
          <TopPerformerPodium
            rows={rows.slice(0, 3)}
            loading={
              !useMockData &&
              rankingQuery.isPending &&
              cellId !== null
            }
          />

          <Box
            sx={{
              minWidth: 0,
              height: { lg: 265 },
            }}
          >
            <ProductivityTrendChart
              data={trend}
              actions={periodActions}
              loading={trendLoading && trend.length === 0}
              emptyMessage={
                useMockData
                  ? "No demo trend data is available for this period."
                  : cellId === null
                    ? "Select a cell to load historical productivity."
                    : "No historical ranking data is available for this period."
              }
            />

            {period === "Custom" && (
              <Paper
                elevation={0}
                sx={{
                  ...panelSx,
                  mt: 1,
                  p: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  flexWrap: "wrap",
                }}
              >
                <Typography
                  sx={{
                    color: "#D9E9FF",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  Custom range
                </Typography>

                <Box
                  component="input"
                  aria-label="Trend from date"
                  type="date"
                  value={customFromDate}
                  max={customToDate || today}
                  onChange={(event) =>
                    setCustomFromDate(event.target.value)
                  }
                  sx={{
                    color: "#FFFFFF",
                    bgcolor: "#0B2453",
                    border: "1px solid #4B9FFF",
                    borderRadius: 1.5,
                    p: 0.5,
                    colorScheme: "dark",
                    font: "inherit",
                    fontSize: 11,
                    minWidth: 132,
                  }}
                />

                <Typography
                  sx={{ color: "#91B7E7", fontSize: 11 }}
                >
                  to
                </Typography>

                <Box
                  component="input"
                  aria-label="Trend to date"
                  type="date"
                  value={customToDate}
                  min={customFromDate || undefined}
                  max={today}
                  onChange={(event) =>
                    setCustomToDate(event.target.value)
                  }
                  sx={{
                    color: "#FFFFFF",
                    bgcolor: "#0B2453",
                    border: "1px solid #4B9FFF",
                    borderRadius: 1.5,
                    p: 0.5,
                    colorScheme: "dark",
                    font: "inherit",
                    fontSize: 11,
                    minWidth: 132,
                  }}
                />

                {!customRangeValid && (
                  <Typography
                    sx={{
                      width: "100%",
                      color: "#FFD27A",
                      fontSize: 11,
                    }}
                  >
                    Choose a valid range of up to 31 days ending
                    today or earlier.
                  </Typography>
                )}
              </Paper>
            )}

            {trendError && (
              <Alert
                severity="error"
                sx={{ mt: 1 }}
                action={
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() =>
                      trendQueries
                        .filter((item) => item.isError)
                        .forEach((item) => void item.refetch())
                    }
                  >
                    Retry
                  </Button>
                }
              >
                {getErrorMessage(trendError)}
              </Alert>
            )}
          </Box>
        </Box>

        {workTypeError && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() =>
                  workTypeQueries
                    .filter((item) => item.isError)
                    .forEach((item) => void item.refetch())
                }
              >
                Retry
              </Button>
            }
          >
            {getErrorMessage(workTypeError)}
          </Alert>
        )}

        {/* BOTTOM ROW */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              lg: "minmax(0, 1.35fr) minmax(250px, .95fr) minmax(240px, .8fr)",
            },
            gap: 1,
            alignItems: "stretch",
          }}
        >
          <LiveRankings
            rows={rows}
            loading={!useMockData && rankingQuery.isFetching}
            cellSelected={!useMockData && cellId !== null}
          />

          {workTypeLoading && !distribution.length ? (
            <Paper
              elevation={0}
              sx={{
                ...panelSx,
                p: 1.5,
                minHeight: 265,
                display: "grid",
                placeItems: "center",
              }}
            >
              <CircularProgress
                size={26}
                sx={{ color: "#35CAFF" }}
              />
            </Paper>
          ) : distribution.length ? (
            <WorkTypeDistributionChart data={distribution} />
          ) : (
            <Paper
              elevation={0}
              sx={{
                ...panelSx,
                p: 1.5,
                minHeight: 265,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Stack
                direction="row"
                spacing={0.75}
                sx={{ alignItems: "center" }}
              >
                <DonutLargeRoundedIcon
                  sx={{ color: "#FFDF55", fontSize: 21 }}
                />

                <Typography
                  sx={{
                    color: "#FFFFFF",
                    fontWeight: 900,
                    fontSize: 17,
                  }}
                >
                  Work Type Distribution
                </Typography>
              </Stack>

              <Box
                sx={{
                  flex: 1,
                  display: "grid",
                  placeItems: "center",
                  textAlign: "center",
                  px: 1,
                }}
              >
                <Typography
                  sx={{
                    color: "#B9CCE8",
                    fontSize: 12.5,
                  }}
                >
                  {cellId === null
                    ? "Select a cell to load work type distribution."
                    : "No work-type production data is available for this date."}
                </Typography>
              </Box>
            </Paper>
          )}

          <QuickInsights
            rows={rows}
            average={average}
            totalProduction={totalProduction}
            cellSelected={useMockData || cellId !== null}
            targetAchievement={
              useMockData
                ? Number(
                  DASHBOARD_MOCK_DATA.kpis[3].displayValue.replace(
                    "%",
                    "",
                  ),
                )
                : null
            }
          />
        </Box>
      </Stack>
    </Box>
  );
}
