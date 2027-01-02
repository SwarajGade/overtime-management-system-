import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  LinearProgress,
  Paper,
  Stack,
  SvgIcon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import LightbulbRoundedIcon from "@mui/icons-material/LightbulbRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DonutLargeRoundedIcon from "@mui/icons-material/DonutLargeRounded";
import { useQueries, useQuery } from "@tanstack/react-query";

import { getErrorMessage } from "../../../utils/errorUtils";
import { useProductivityWorkTypes } from "../hooks/useProductivityWorkTypes";
import { getProductivityRanking } from "../ranking/api/productivityRankingApi";
import type { ProductionRankRow } from "../ranking/types/productivityRanking.types";
import {
  ProductivityTrendChart,
  WorkTypeDistributionChart,
} from "../production/components/CompanyProductivityCharts";
import type {
  ProductivityTrendPoint,
  WorkTypePerformance,
} from "../production/types/companyProductivity.types";
import {
  DASHBOARD_MOCK_DATA,
  type DashboardMockEmployee,
} from "../mocks/dashboardMockData";

type TrendPeriod = "7 Days" | "30 Days" | "Custom";
type DashboardEmployee = ProductionRankRow & { avatarUrl?: string | null };

const mockModeAvailable = import.meta.env.DEV && import.meta.env.VITE_DASHBOARD_MOCK_MODE === "true";

const panelSx = {
  background: "linear-gradient(145deg, #071b45 0%, #04112d 100%)",
  border: "1px solid rgba(43,145,255,.72)",
  boxShadow: "0 0 12px rgba(0,130,255,.18), inset 0 0 18px rgba(24,91,180,.08)",
  color: "#f5f8ff",
  borderRadius: 2.5,
};

function shiftDate(date: string, offset: number) {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + offset));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}

function dateRange(start: string, end: string): string[] {
  if (!start || !end || start > end) return [];
  const dayCount = Math.floor((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
  if (!Number.isFinite(dayCount) || dayCount < 1 || dayCount > 31) return [];
  return Array.from({ length: dayCount }, (_, index) => shiftDate(start, index));
}

function averageProductivity(rows: ProductionRankRow[]) {
  if (!rows.length) return null;
  const total = rows.reduce((sum, row) => sum + (Number(row.productivityPercentage) || 0), 0);
  return total / rows.length;
}

function trendSummary(current: number | null, previous: number | null) {
  if (current === null || previous === null || !Number.isFinite(current) || !Number.isFinite(previous)) return null;
  const change = current - previous;
  return {
    text: `${change > 0 ? "+" : ""}${change.toFixed(1)}%`,
    positive: change >= 0,
  };
}

function numberText(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  return Number(value).toLocaleString("en-IN", { maximumFractionDigits: 1 });
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
}

const kpiThemes = {
  blue: { stops: ["#023CBD", "#012D95", "#012475", "#013A9E", "#054EC4"], border: "#1F8AEC", icon: "#5CB4FA", outerGlow: "rgba(31,138,236,.35)", innerGlow: "rgba(92,180,250,.15)" },
  green: { stops: ["#02B92C", "#01902A", "#016023", "#017027", "#038B27"], border: "#3FD968", icon: "#64FE91", outerGlow: "rgba(63,217,104,.35)", innerGlow: "rgba(100,254,145,.15)" },
  purple: { stops: ["#6B02C1", "#4D00A1", "#310077", "#4C0494", "#5E0BB1"], border: "#A04CEC", icon: "#C86CFE", outerGlow: "rgba(160,76,236,.35)", innerGlow: "rgba(200,108,254,.15)" },
  orange: { stops: ["#E58A0A", "#C46E06", "#7A3C03", "#9A4C03", "#B65F03"], border: "#FFB52E", icon: "#FFD04A", outerGlow: "rgba(255,181,46,.35)", innerGlow: "rgba(255,208,74,.15)" },
} as const;

function KpiArtwork({ kind }: { kind: "hourglass" | "growth" | "bars" | "target" }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  if (kind === "hourglass") {
    return <SvgIcon viewBox="0 0 64 64"><path {...common} d="M13 8h38M13 56h38M18 10v9c0 8 14 12 14 13s-14 5-14 13v9M46 10v9c0 8-14 12-14 13s14 5 14 13v9" /></SvgIcon>;
  }
  if (kind === "growth") {
    return <SvgIcon viewBox="0 0 64 64"><path d="M7 45h8v11H7zM19 38h8v18h-8zM31 30h8v26h-8zM43 21h8v35h-8z" fill="currentColor" /><path {...common} d="M7 36 22 23l9 7L53 9M42 9h11v11" /></SvgIcon>;
  }
  if (kind === "bars") {
    return <SvgIcon viewBox="0 0 64 64"><path d="M8 43h12v13H8zM26 30h12v26H26zM44 15h12v41H44z" fill="currentColor" /></SvgIcon>;
  }
  return <SvgIcon viewBox="0 0 64 64"><circle {...common} cx="29" cy="35" r="23" /><circle {...common} cx="29" cy="35" r="14" /><circle {...common} cx="29" cy="35" r="5" /><path {...common} d="m29 35 24-24m-12 0h12v12" /></SvgIcon>;
}

function KpiCard({
  title,
  value,
  icon,
  theme,
  trend,
}: {
  title: string;
  value: string;
  icon: ReactNode;
  theme: (typeof kpiThemes)[keyof typeof kpiThemes];
  trend?: { text: string; positive: boolean } | null;
}) {
  return (
    <Paper
      sx={{
        position: "relative",
        isolation: "isolate",
        overflow: "hidden",
        boxSizing: "border-box",
        p: { xs: 1.5, md: 2 },
        height: { xs: 112, sm: 120 },
        minWidth: 0,
        borderRadius: "22px",
        color: "#fff",
        background: `radial-gradient(ellipse at 52% 46%, ${theme.stops[0]}55 0%, ${theme.stops[0]}22 38%, transparent 74%), radial-gradient(ellipse at 12% 52%, ${theme.icon}80 0%, ${theme.icon}38 18%, transparent 38%), linear-gradient(180deg, rgba(255,255,255,.22) 0%, rgba(255,255,255,.065) 26%, transparent 52%), linear-gradient(110deg, ${theme.stops[0]} 0%, ${theme.stops[1]} 18%, ${theme.stops[2]} 50%, ${theme.stops[3]} 82%, ${theme.stops[4]} 100%)`,
        border: `2px solid ${theme.border}`,
        boxShadow: `0 0 22px ${theme.outerGlow.replace(".35", ".42")}, 0 0 38px ${theme.outerGlow.replace(".35", ".22")}, inset 0 1px 0 rgba(255,255,255,.4), inset 0 0 18px ${theme.innerGlow}`,
        transition: "box-shadow 180ms ease, transform 180ms ease",
        "&:hover": { transform: "translateY(-1px)", boxShadow: `0 0 26px ${theme.outerGlow.replace(".35", ".46")}, 0 0 42px ${theme.outerGlow.replace(".35", ".24")}, inset 0 1px 0 rgba(255,255,255,.44), inset 0 0 20px ${theme.innerGlow}` },
        "&::before": {
          content: '""',
          position: "absolute",
          top: 1,
          left: 18,
          right: 18,
          height: 2,
          borderRadius: "99px",
          background: `linear-gradient(90deg, transparent, ${theme.icon}, rgba(255,255,255,.88), ${theme.icon}, transparent)`,
          boxShadow: `0 0 9px ${theme.icon}`,
          zIndex: 2,
          pointerEvents: "none",
        },
        "&::after": {
          content: '""',
          position: "absolute",
          inset: 0,
          zIndex: -1,
          borderRadius: "inherit",
          background: `radial-gradient(ellipse at 100% 0%, ${theme.icon}28 0%, transparent 43%)`,
          pointerEvents: "none",
        },
      }}
    >
      <Stack direction="row" spacing={{ xs: 1.25, md: 1.75 }} sx={{ position: "relative", zIndex: 3, alignItems: "center", height: "100%", minWidth: 0 }}>
        <Box sx={{ color: theme.icon, display: "flex", flexShrink: 0, filter: `drop-shadow(0 0 5px ${theme.icon}cc) drop-shadow(0 0 11px ${theme.icon}88)`, "& svg": { fontSize: { xs: 48, md: 54 } } }}>{icon}</Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: { xs: 29, sm: 35, lg: 37 }, fontWeight: 800, lineHeight: 1, letterSpacing: "-.035em", fontVariantNumeric: "tabular-nums", textShadow: "0 1px 8px rgba(0,0,0,.22)" }}>{value}</Typography>
          <Typography noWrap sx={{ mt: 0.55, fontWeight: 700, fontSize: { xs: 14.5, md: 16 }, lineHeight: 1.15 }}>{title}</Typography>
          {trend && <Typography sx={{ mt: 0.45, color: trend.positive ? "#26f783" : "#ff5b61", fontSize: 12.5, lineHeight: 1.1, fontWeight: 700, textShadow: "0 0 7px rgba(0,0,0,.32)" }}>{trend.positive ? "▲" : "▼"} {trend.text}</Typography>}
        </Box>
      </Stack>
    </Paper>
  );
}

function TopPerformerPodium({ rows, loading }: { rows: DashboardEmployee[]; loading: boolean }) {
  const slots = [
    { row: rows[1], rank: 2, height: 122, color: "linear-gradient(180deg,#c6d8ec,#38577c)" },
    { row: rows[0], rank: 1, height: 154, color: "linear-gradient(180deg,#ffe66d,#c77b08)" },
    { row: rows[2], rank: 3, height: 110, color: "linear-gradient(180deg,#d99a54,#68401c)" },
  ];

  return (
    <Paper
      sx={{
        ...panelSx,
        p: 1.5,
        minHeight: 286,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative",
        backgroundImage: "radial-gradient(circle at 50% 18%, rgba(255,196,55,.2), transparent 43%), linear-gradient(145deg,#061a43,#03102a)",
      }}
    >
      <Stack direction="row" spacing={0.75} sx={{ mb: 0.5, alignItems: "center" }}>
        <EmojiEventsRoundedIcon sx={{ color: "#ffdf55", fontSize: 21 }} />
        <Typography sx={{ fontWeight: 900, fontSize: 17 }}>Top Performers</Typography>
      </Stack>
      <Box sx={{ flex: 1, minHeight: 0, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: { xs: 0.5, sm: 1.25 }, position: "relative" }}>
        {loading && !rows.length ? (
          <CircularProgress size={28} sx={{ color: "#35caff", alignSelf: "center" }} />
        ) : !rows.length ? (
          <Typography sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", px: 3, textAlign: "center", color: "#b9cce8", fontSize: 13 }}>
            Select a cell to load the top performers.
          </Typography>
        ) : null}
        {slots.map(({ row, rank, height, color }) => (
          <Box key={rank} sx={{ width: "31%", minWidth: 0, textAlign: "center", zIndex: 1, visibility: row ? "visible" : "hidden" }}>
            <Typography sx={{ height: 27, color: rank === 1 ? "#ffe16b" : "#c5d8f5", fontSize: rank === 1 ? 23 : 18, lineHeight: 1.3 }}>{rank === 1 ? "👑" : rank === 2 ? "🥈" : "🥉"}</Typography>
            <Avatar src={row?.avatarUrl ?? undefined} sx={{ width: rank === 1 ? 58 : 50, height: rank === 1 ? 58 : 50, mx: "auto", mb: 0.5, border: "3px solid #9bdcff", bgcolor: rank === 1 ? "#8b6b22" : rank === 2 ? "#537496" : "#82572e", fontWeight: 800 }}>
              {row ? initials(row.fullName) : ""}
            </Avatar>
            <Box sx={{ height, borderRadius: "9px 9px 0 0", px: 0.5, pt: 0.75, background: color, color: "#10182a", border: "1px solid rgba(255,226,117,.8)", boxShadow: "0 0 14px rgba(255,190,30,.28)" }}>
              <Typography sx={{ fontSize: 23, fontWeight: 900, lineHeight: 1.1 }}>{rank}</Typography>
              <Typography noWrap title={row?.fullName} sx={{ fontSize: 11, fontWeight: 900 }}>{row?.fullName}</Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 900 }}>{row ? `${numberText(row.productivityPercentage)}%` : ""}</Typography>
              {rank === 1 && row && <Typography sx={{ mt: 0.6, px: 0.3, py: 0.2, borderRadius: 1, bgcolor: "#fff2a8", fontSize: 9, fontWeight: 900 }}>Top Performer</Typography>}
            </Box>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}

function LiveRankings({ rows, loading, cellSelected }: { rows: DashboardEmployee[]; loading: boolean; cellSelected: boolean }) {
  const rankColors = ["#ffd34e", "#c6d8ec", "#d99a54", "#42b9ef", "#44d568", "#ae58df"];

  return (
    <Paper sx={{ ...panelSx, p: 1.5, minWidth: 0, height: "100%" }}>
      <Stack direction="row" sx={{ mb: 0.75, alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
        <Typography sx={{ fontWeight: 900, fontSize: 17 }}><EmojiEventsRoundedIcon sx={{ color: "#ffdf55", verticalAlign: "middle", mr: 0.5 }} />Live Rankings</Typography>
        {cellSelected && <Typography sx={{ fontSize: 10.5, color: loading ? "#8ec8ff" : "#62ef78", whiteSpace: "nowrap" }}>● {loading ? "Updating" : "Refreshes every 15 sec"}</Typography>}
      </Stack>
      {loading && !rows.length ? (
        <Box sx={{ py: 4, display: "grid", placeItems: "center" }}><CircularProgress size={26} sx={{ color: "#35caff" }} /></Box>
      ) : rows.length ? (
        <Box sx={{ overflowX: "auto" }}>
          <Table size="small" sx={{ minWidth: 440, "& th": { color: "#cfe4ff", borderColor: "rgba(90,151,220,.3)", fontSize: 10.5, fontWeight: 800, px: 0.75 }, "& td": { color: "#fff", borderColor: "rgba(90,151,220,.22)", py: 0.65, px: 0.75 } }}>
            <TableHead><TableRow><TableCell>#</TableCell><TableCell>Employee</TableCell><TableCell>Productivity</TableCell><TableCell align="right">Productivity %</TableCell></TableRow></TableHead>
            <TableBody>
              {rows.slice(0, 6).map((person, index) => (
                <TableRow key={person.mainKarigerId} sx={{ bgcolor: index === 0 ? "rgba(255,190,35,.17)" : "transparent" }}>
                  <TableCell sx={{ width: 30 }}><Typography sx={{ color: rankColors[index], fontWeight: 900, fontSize: 12 }}>{index === 0 ? "♛" : person.rank ?? index + 1}</Typography></TableCell>
                  <TableCell sx={{ minWidth: 135 }}>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", minWidth: 0 }}>
                      <Avatar src={person.avatarUrl ?? undefined} sx={{ width: 26, height: 26, fontSize: 10, bgcolor: "#236b9c" }}>{initials(person.fullName)}</Avatar>
                      <Typography noWrap title={person.fullName} sx={{ fontSize: 10.5, fontWeight: 700 }}>{person.fullName}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ minWidth: 105 }}>
                    <LinearProgress
                      variant="determinate"
      value={Math.max(0, Math.min(100, Number(person.productivityPercentage) || 0))}
                      sx={{ height: 9, borderRadius: 10, bgcolor: "#122b51", border: "1px solid #315783", "& .MuiLinearProgress-bar": { borderRadius: 10, background: rankColors[index] } }}
                    />
                  </TableCell>
                  <TableCell align="right" sx={{ fontSize: 10.5, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{numberText(person.productivityPercentage)}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      ) : (
        <Typography sx={{ py: 4, color: "#b9cce8", textAlign: "center", fontSize: 13 }}>
          {cellSelected ? "No production imported for this cell and date." : "Select a cell to view live rankings."}
        </Typography>
      )}
    </Paper>
  );
}

function QuickInsights({ rows, average, totalProduction, cellSelected, targetAchievement }: { rows: DashboardEmployee[]; average: number | null; totalProduction: number; cellSelected: boolean; targetAchievement?: number | null }) {
  const topPerson = rows[0];
  return (
    <Paper sx={{ ...panelSx, p: 1.5, minWidth: 0, height: "100%" }}>
      <Stack direction="row" spacing={0.75} sx={{ mb: 1.25, alignItems: "center" }}>
        <LightbulbRoundedIcon sx={{ color: "#ffdf55" }} />
        <Typography sx={{ fontWeight: 900, fontSize: 17 }}>Quick Insights</Typography>
      </Stack>
      <Stack spacing={1}>
        {topPerson ? (
          <Insight text={`${topPerson.fullName} is leading with ${numberText(topPerson.productivityPercentage)}% productivity.`} />
        ) : (
          <Typography sx={{ color: "#b9cce8", fontSize: 12.5 }}>{cellSelected ? "No leading performer is available for this date." : "Select a cell to load productivity insights."}</Typography>
        )}
        {average !== null && <Insight text={`Overall productivity is ${average.toFixed(1)}% across ${rows.length} ranked employees.`} />}
        {targetAchievement !== undefined && targetAchievement !== null
          ? <Insight text={`Target achieved at ${numberText(targetAchievement)}%.`} />
          : rows.length > 0 && <Insight text={`Recorded production totals ${numberText(totalProduction)} for this cell and date.`} />}
      </Stack>
    </Paper>
  );
}

function Insight({ text }: { text: string }) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: "flex-start", p: 0.75, borderRadius: 1.25, border: "1px solid rgba(90,151,220,.18)", bgcolor: "rgba(255,255,255,.025)" }}>
      <CheckCircleRoundedIcon sx={{ color: "#4ee878", fontSize: 19, mt: 0.1, flexShrink: 0 }} />
      <Typography sx={{ fontSize: 13, lineHeight: 1.4 }}>{text}</Typography>
    </Stack>
  );
}

export default function DailyProductivityDashboardContent({
  cellId,
  selectedDate,
  today,
}: {
  cellId: number | null;
  selectedDate: string;
  today: string;
}) {
  const [useMockData, setUseMockData] = useState(mockModeAvailable);
  const [period, setPeriod] = useState<TrendPeriod>("7 Days");
  const [customFromDate, setCustomFromDate] = useState(() => shiftDate(today, -6));
  const [customToDate, setCustomToDate] = useState(today);
  const validDate = Boolean(selectedDate) && selectedDate <= today;
  const customDates = useMemo(() => dateRange(customFromDate, customToDate), [customFromDate, customToDate]);
  const customRangeValid = customDates.length > 0 && customToDate <= today;

  const rankingQuery = useQuery({
    queryKey: ["daily-productivity", "dashboard-ranking", cellId, selectedDate],
    enabled: !useMockData && cellId !== null && validDate,
    queryFn: ({ signal }) => {
      if (cellId === null) throw new Error("Select a cell.");
      return getProductivityRanking(cellId, selectedDate, selectedDate, null, signal);
    },
    refetchInterval: !useMockData && cellId !== null && validDate ? 15_000 : false,
    refetchOnWindowFocus: true,
  });

  const workTypesQuery = useProductivityWorkTypes(true, !useMockData);
  const workTypes = (workTypesQuery.data ?? []).filter((item) => item.active);

  const trendDates = useMemo(() => {
    if ((!useMockData && cellId === null) || !validDate) return [];
    if (period === "Custom") return customRangeValid ? customDates : [];
    const days = period === "30 Days" ? 30 : 7;
    return Array.from({ length: days }, (_, index) => shiftDate(selectedDate, index - days + 1));
  }, [cellId, customDates, customRangeValid, period, selectedDate, useMockData, validDate]);

  const trendQueryDates = useMemo(
    () => trendDates.filter((day) => day !== selectedDate),
    [selectedDate, trendDates],
  );

  const trendQueries = useQueries({
    queries: trendQueryDates.map((day) => ({
      queryKey: ["daily-productivity", "dashboard-trend", cellId, day],
      enabled: !useMockData && cellId !== null,
      queryFn: ({ signal }: { signal: AbortSignal }) => {
        if (cellId === null) throw new Error("Select a cell.");
        return getProductivityRanking(cellId, day, day, null, signal);
      },
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    })),
  });

  const workTypeQueries = useQueries({
    queries: workTypes.map((workType) => ({
      queryKey: ["daily-productivity", "dashboard-work-type", cellId, selectedDate, workType.id],
      enabled: !useMockData && cellId !== null && validDate,
      queryFn: ({ signal }: { signal: AbortSignal }) => {
        if (cellId === null) throw new Error("Select a cell.");
        return getProductivityRanking(cellId, selectedDate, selectedDate, workType.id, signal);
      },
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    })),
  });

  const rows: DashboardEmployee[] = useMockData
    ? DASHBOARD_MOCK_DATA.employees as DashboardMockEmployee[]
    : rankingQuery.data?.rows ?? [];
  const topProductivity = rows.length ? Math.max(...rows.map((row) => Number(row.productivityPercentage) || 0)) : null;
  const average = averageProductivity(rows);
  const totalProduction = rows.reduce((sum, row) => sum + (Number(row.totalProduction) || 0), 0);
  const priorDayIndex = trendQueryDates.indexOf(shiftDate(selectedDate, -1));
  const priorDayRows = priorDayIndex >= 0 ? trendQueries[priorDayIndex]?.data?.rows ?? [] : [];
  const priorDayTopProductivity = priorDayRows.length ? Math.max(...priorDayRows.map((row) => Number(row.productivityPercentage) || 0)) : null;
  const priorDayAverage = averageProductivity(priorDayRows);
  const topProductivityTrend = trendSummary(topProductivity, priorDayTopProductivity);
  const averageProductivityTrend = trendSummary(average, priorDayAverage);
  const liveTrend: ProductivityTrendPoint[] = trendDates.flatMap((day) => {
    const queryIndex = trendQueryDates.indexOf(day);
    const result = day === selectedDate ? rankingQuery.data : queryIndex >= 0 ? trendQueries[queryIndex]?.data : undefined;
    const value = result ? averageProductivity(result.rows) : null;
    return value === null ? [] : [{ date: new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" }).replaceAll("/", "-"), productivity: value }];
  });
  const mockTrend = useMemo(() => {
    if (period === "7 Days") return DASHBOARD_MOCK_DATA.trend;
    const dates = period === "Custom" ? customDates : trendDates;
    if (!dates.length) return [];
    return dates.map((day, index) => {
      const progress = dates.length === 1 ? 1 : index / (dates.length - 1);
      const value = index === dates.length - 1 ? 98.5 : Math.max(45, Math.min(95, 52 + progress * 39 + Math.sin(index * 0.7) * 3));
      return { date: new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" }).replaceAll("/", "-"), productivity: Number(value.toFixed(1)) };
    });
  }, [customDates, period, trendDates]);
  const trend = useMockData ? mockTrend : liveTrend;
  const liveDistribution: WorkTypePerformance[] = workTypes.flatMap((workType, index) => {
    const result = workTypeQueries[index]?.data;
    if (!result) return [];
    const actual = result.rows.reduce((sum, row) => sum + (Number(row.totalProduction) || 0), 0);
    return actual > 0 ? [{ name: workType.name, actual, target: workType.target, productivity: averageProductivity(result.rows) ?? 0 }] : [];
  });
  const distribution = useMockData ? DASHBOARD_MOCK_DATA.workTypes : liveDistribution;
  const trendLoading = !useMockData && cellId !== null && (rankingQuery.isPending || trendQueries.some((item) => item.isPending));
  const workTypeLoading = !useMockData && (workTypesQuery.isPending || (cellId !== null && workTypeQueries.some((item) => item.isPending)));
  const trendError = trendQueries.find((item) => item.isError)?.error;
  const workTypeError = workTypeQueries.find((item) => item.isError)?.error;

  const periodActions = (
    <Stack direction="row" spacing={0.5}>
      {(["7 Days", "30 Days", "Custom"] as const).map((item) => (
        <Button
          key={item}
          size="small"
          onClick={() => {
            if (item === "Custom") {
              setCustomFromDate(shiftDate(selectedDate || today, -6));
              setCustomToDate(selectedDate || today);
            }
            setPeriod(item);
          }}
          variant={period === item ? "contained" : "outlined"}
          sx={{ minWidth: 0, px: 1.1, py: 0.25, borderRadius: 5, fontSize: 10.5, fontWeight: 800, color: "#fff", borderColor: "#4d83bd", bgcolor: period === item ? "#0879df" : "transparent", whiteSpace: "nowrap" }}
        >
          {item}
        </Button>
      ))}
    </Stack>
  );

  return (
    <Box sx={{ width: "100%", minWidth: 0, boxSizing: "border-box", p: { xs: 1, md: 1.5 }, color: "#f5f8ff" }}>
      {rankingQuery.isError && (
        <Alert severity="error" sx={{ mb: 1.5 }} action={<Button color="inherit" size="small" onClick={() => void rankingQuery.refetch()}>Retry</Button>}>
          {getErrorMessage(rankingQuery.error)}
        </Alert>
      )}
      {workTypesQuery.isError && (
        <Alert severity="error" sx={{ mb: 1.5 }} action={<Button color="inherit" size="small" onClick={() => void workTypesQuery.refetch()}>Retry</Button>}>
          {getErrorMessage(workTypesQuery.error)}
        </Alert>
      )}

      {mockModeAvailable && (
        <Stack direction="row" spacing={1} sx={{ mb: 1, alignItems: "center", justifyContent: "flex-end" }}>
          <Typography sx={{ color: useMockData ? "#ffdf55" : "#86c4ff", fontSize: 11, fontWeight: 800, letterSpacing: 0.4 }}>
            {useMockData ? "DEMO DATA · NOT LIVE" : "LIVE API DATA"}
          </Typography>
          <Button size="small" variant="outlined" onClick={() => setUseMockData((enabled) => !enabled)} sx={{ minWidth: 0, px: 1.2, py: 0.25, color: "#e9f4ff", borderColor: "#4d83bd", fontSize: 10.5, fontWeight: 800 }}>
            Switch to {useMockData ? "live" : "demo"}
          </Button>
        </Stack>
      )}

      <Stack spacing={1.5}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" }, gap: 1.5 }}>
          <KpiCard title="Idle Overall Time" value={useMockData ? DASHBOARD_MOCK_DATA.kpis[0].displayValue : "—"} icon={<KpiArtwork kind="hourglass" />} theme={kpiThemes.blue} trend={useMockData ? { text: DASHBOARD_MOCK_DATA.kpis[0].trendValue, positive: false } : null} />
          <KpiCard title="Top Productivity" value={useMockData ? DASHBOARD_MOCK_DATA.kpis[1].displayValue : topProductivity === null ? "—" : `${topProductivity.toFixed(1)}%`} icon={<KpiArtwork kind="growth" />} theme={kpiThemes.green} trend={useMockData ? { text: DASHBOARD_MOCK_DATA.kpis[1].trendValue, positive: true } : topProductivityTrend} />
          <KpiCard title="Avg Productivity" value={useMockData ? DASHBOARD_MOCK_DATA.kpis[2].displayValue : average === null ? "—" : `${average.toFixed(1)}%`} icon={<KpiArtwork kind="bars" />} theme={kpiThemes.purple} trend={useMockData ? { text: DASHBOARD_MOCK_DATA.kpis[2].trendValue, positive: true } : averageProductivityTrend} />
          <KpiCard title="Target Achievement" value={useMockData ? DASHBOARD_MOCK_DATA.kpis[3].displayValue : "—"} icon={<KpiArtwork kind="target" />} theme={kpiThemes.orange} trend={useMockData ? { text: DASHBOARD_MOCK_DATA.kpis[3].trendValue, positive: true } : null} />
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, .95fr) minmax(0, 1.05fr)" }, gap: 1.5, alignItems: "stretch" }}>
          <TopPerformerPodium rows={rows.slice(0, 3)} loading={!useMockData && rankingQuery.isPending && cellId !== null} />
          <Box sx={{ minWidth: 0 }}>
            <ProductivityTrendChart
              data={trend}
              actions={periodActions}
              loading={trendLoading && trend.length === 0}
              emptyMessage={useMockData ? "No demo trend data is available for this period." : cellId === null ? "Select a cell to load historical productivity." : "No historical ranking data is available for this period."}
            />
            {period === "Custom" && (
              <Paper sx={{ ...panelSx, mt: 1, p: 1, display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                <Typography sx={{ color: "#d9e9ff", fontSize: 11, fontWeight: 700 }}>Custom range</Typography>
                <Box component="input" aria-label="Trend from date" type="date" value={customFromDate} max={customToDate || today} onChange={(event) => setCustomFromDate(event.target.value)} sx={{ color: "#fff", bgcolor: "#0b2453", border: "1px solid #4b9fff", borderRadius: 1.5, p: 0.5, colorScheme: "dark", font: "inherit", fontSize: 11, minWidth: 132 }} />
                <Typography sx={{ color: "#91b7e7", fontSize: 11 }}>to</Typography>
                <Box component="input" aria-label="Trend to date" type="date" value={customToDate} min={customFromDate || undefined} max={today} onChange={(event) => setCustomToDate(event.target.value)} sx={{ color: "#fff", bgcolor: "#0b2453", border: "1px solid #4b9fff", borderRadius: 1.5, p: 0.5, colorScheme: "dark", font: "inherit", fontSize: 11, minWidth: 132 }} />
                {!customRangeValid && <Typography sx={{ width: "100%", color: "#ffd27a", fontSize: 11 }}>Choose a valid range of up to 31 days ending today or earlier.</Typography>}
              </Paper>
            )}
            {trendError && <Alert severity="error" sx={{ mt: 1 }} action={<Button color="inherit" size="small" onClick={() => trendQueries.filter((item) => item.isError).forEach((item) => void item.refetch())}>Retry</Button>}>{getErrorMessage(trendError)}</Alert>}
          </Box>
        </Box>

        {workTypeError && <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => workTypeQueries.filter((item) => item.isError).forEach((item) => void item.refetch())}>Retry</Button>}>{getErrorMessage(workTypeError)}</Alert>}
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.35fr) minmax(250px, .95fr) minmax(240px, .8fr)" }, gap: 1.5, alignItems: "stretch" }}>
          <LiveRankings rows={rows} loading={!useMockData && rankingQuery.isFetching} cellSelected={!useMockData && cellId !== null} />
          {workTypeLoading && !distribution.length ? (
            <Paper sx={{ ...panelSx, p: 1.5, minHeight: 230, display: "grid", placeItems: "center" }}><CircularProgress size={26} sx={{ color: "#35caff" }} /></Paper>
          ) : distribution.length ? (
            <WorkTypeDistributionChart data={distribution} />
          ) : (
            <Paper sx={{ ...panelSx, p: 1.5, minHeight: 230, display: "flex", flexDirection: "column" }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                <DonutLargeRoundedIcon sx={{ color: "#ffdf55", fontSize: 21 }} />
                <Typography sx={{ fontWeight: 900, fontSize: 17 }}>Work Type Distribution</Typography>
              </Stack>
              <Box sx={{ flex: 1, display: "grid", placeItems: "center", textAlign: "center", px: 1 }}>
                <Typography sx={{ color: "#b9cce8", fontSize: 12.5 }}>{cellId === null ? "Select a cell to load work type distribution." : "No work-type production data is available for this date."}</Typography>
              </Box>
            </Paper>
          )}
          <QuickInsights rows={rows} average={average} totalProduction={totalProduction} cellSelected={useMockData || cellId !== null} targetAchievement={useMockData ? Number(DASHBOARD_MOCK_DATA.kpis[3].displayValue.replace("%", "")) : null} />
        </Box>
      </Stack>
    </Box>
  );
}
