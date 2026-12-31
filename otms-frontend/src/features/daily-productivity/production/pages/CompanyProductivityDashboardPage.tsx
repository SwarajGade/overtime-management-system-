import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import QueryStatsRoundedIcon from "@mui/icons-material/QueryStatsRounded";
import GpsFixedRoundedIcon from "@mui/icons-material/GpsFixedRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import LightbulbRoundedIcon from "@mui/icons-material/LightbulbRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useCells } from "../../hooks/useCells";
import { useProductivityWorkTypes } from "../../hooks/useProductivityWorkTypes";
import { getProductivityRanking } from "../../ranking/api/productivityRankingApi";
import type { ProductionRankRow } from "../../ranking/types/productivityRanking.types";
import { getErrorMessage } from "../../../../utils/errorUtils";
import {
  ProductivityTrendChart,
  WorkTypeDistributionChart,
} from "../components/CompanyProductivityCharts";
import type {
  KarigerPerformance,
  ProductivityTrendPoint,
  WorkTypePerformance,
} from "../types/companyProductivity.types";

const navy = "#061536";
const panelSx = {
  background: "linear-gradient(145deg, #071b45 0%, #04112d 100%)",
  border: "1px solid rgba(43,145,255,.78)",
  boxShadow: "0 0 13px rgba(0,130,255,.24), inset 0 0 20px rgba(24,91,180,.09)",
  color: "#f5f8ff",
  borderRadius: 2.5,
};

function todayIso() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function shiftDate(date: string, offset: number) {
  const value = new Date(`${date}T12:00:00+05:30`);
  value.setDate(value.getDate() + offset);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function shortDate(date: string) {
  return new Date(`${date}T12:00:00+05:30`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
  });
}

function numberText(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  return Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function averageProductivity(rows: ProductionRankRow[]) {
  if (!rows.length) return null;
  return rows.reduce((sum, row) => sum + Number(row.productivityPercentage || 0), 0) / rows.length;
}

function KpiCard({
  title,
  value,
  caption,
  icon,
  color,
}: {
  title: string;
  value: string;
  caption: string;
  icon: ReactNode;
  color: string;
}) {
  return (
    <Paper sx={{ p: 1.7, minHeight: 105, borderRadius: 2.5, color: "#fff", background: `linear-gradient(135deg, ${color} 0%, #071735 115%)`, border: `1px solid ${color}`, boxShadow: `0 0 16px ${color}88` }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <Box sx={{ color: "#fff", display: "flex", "& svg": { fontSize: 43 } }}>{icon}</Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: { xs: 23, sm: 29 }, fontWeight: 900, lineHeight: 1.1 }}>{value}</Typography>
          <Typography sx={{ fontWeight: 800, fontSize: 14 }}>{title}</Typography>
          <Typography sx={{ color: "#d6e5ff", fontSize: 11 }}>{caption}</Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

function Podium({ people }: { people: KarigerPerformance[] }) {
  if (!people.length) {
    return <Paper sx={{ ...panelSx, p: 2, minHeight: 300, display: "grid", placeItems: "center" }}>
      <Typography color="#b9cce8">No ranking data available for this cell and date.</Typography>
    </Paper>;
  }
  const ordered = [people[1], people[0], people[2]].filter(Boolean);
  const heights = [112, 145, 102];
  return (
    <Paper sx={{ ...panelSx, p: 1.5, minHeight: 300, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: { xs: 0.5, sm: 1.5 }, overflow: "hidden", position: "relative", backgroundImage: "radial-gradient(circle at 50% 25%, rgba(255,196,55,.22), transparent 43%), linear-gradient(145deg,#061a43,#03102a)" }}>
      {ordered.map((person, index) => {
        const isFirst = index === 1;
        const rank = isFirst ? 1 : index === 0 ? 2 : 3;
        return (
          <Box key={person.id} sx={{ width: "31%", textAlign: "center", zIndex: 1 }}>
            <Typography sx={{ fontSize: isFirst ? 29 : 23 }}>{isFirst ? "👑" : rank === 2 ? "🥈" : "🥉"}</Typography>
            <Avatar sx={{ width: isFirst ? 62 : 54, height: isFirst ? 62 : 54, mx: "auto", mb: 0.5, border: "3px solid #9bdcff", bgcolor: ["#2372a7", "#8b5a27", "#35618a"][index], fontWeight: 900 }}>
              {person.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}
            </Avatar>
            <Box sx={{ height: heights[index], borderRadius: "9px 9px 0 0", px: 0.5, pt: 1, background: isFirst ? "linear-gradient(180deg,#ffe66d,#c77b08)" : rank === 2 ? "linear-gradient(180deg,#c6d8ec,#38577c)" : "linear-gradient(180deg,#d99a54,#68401c)", color: "#10182a", border: "1px solid rgba(255,226,117,.8)", boxShadow: "0 0 15px rgba(255,190,30,.35)" }}>
              <Typography sx={{ fontSize: isFirst ? 25 : 21, fontWeight: 900 }}>{rank}</Typography>
              <Typography noWrap sx={{ fontSize: 12, fontWeight: 900 }}>{person.name}</Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 900 }}>{person.productivity.toFixed(1)}%</Typography>
              {isFirst && <Chip size="small" label="Top Performer" sx={{ mt: 0.5, bgcolor: "#fff2a8", fontWeight: 900, fontSize: 10 }} />}
            </Box>
          </Box>
        );
      })}
    </Paper>
  );
}

function TextDate({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Box component="input" type="date" value={value} max={todayIso()} onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)} sx={{ color: "#fff", bgcolor: "#0b2453", border: "1px solid #4b9fff", borderRadius: 2, p: 0.8, colorScheme: "dark", font: "inherit", fontSize: 12, minWidth: 135 }} />
  );
}

export default function CompanyProductivityDashboardPage() {
  const today = todayIso();
  const cellsQuery = useCells();
  const workTypesQuery = useProductivityWorkTypes(true);
  const cells = cellsQuery.data ?? [];
  const workTypes = (workTypesQuery.data ?? []).filter((item) => item.active);
  const [cellId, setCellId] = useState<number | "">("");
  const [range, setRange] = useState<"7 Days" | "30 Days" | "Custom">("7 Days");
  const [date, setDate] = useState(today);

  useEffect(() => {
    if (cellId === "" && cells.length) setCellId(cells[0].id);
  }, [cellId, cells]);

  const selectedCell = cells.find((cell) => cell.id === cellId);
  const trendDays = range === "30 Days" ? 30 : 7;
  const trendDates = useMemo(
    () => Array.from({ length: trendDays }, (_, index) => shiftDate(date, index - trendDays + 1)),
    [date, trendDays],
  );

  const rankingQuery = useQuery({
    queryKey: ["daily-productivity", "dashboard-ranking", cellId, date],
    enabled: cellId !== "" && Boolean(date),
    queryFn: ({ signal }) => getProductivityRanking(Number(cellId), date, date, null, signal),
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  const trendQueries = useQueries({
    queries: trendDates.map((day) => ({
      queryKey: ["daily-productivity", "dashboard-trend", cellId, day],
      enabled: cellId !== "",
      queryFn: ({ signal }) => getProductivityRanking(Number(cellId), day, day, null, signal),
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    })),
  });

  const workTypeQueries = useQueries({
    queries: workTypes.map((workType) => ({
      queryKey: ["daily-productivity", "dashboard-work-type", cellId, date, workType.id],
      enabled: cellId !== "",
      queryFn: ({ signal }) => getProductivityRanking(Number(cellId), date, date, workType.id, signal),
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    })),
  });

  const rows = rankingQuery.data?.rows ?? [];
  const topProductivity = rows.length ? Math.max(...rows.map((row) => Number(row.productivityPercentage) || 0)) : null;
  const average = averageProductivity(rows);
  const topPeople: KarigerPerformance[] = rows.slice(0, 6).map((row) => ({
    id: row.mainKarigerId,
    employeeCode: row.employeeCode,
    name: row.fullName,
    cellName: selectedCell?.name ?? "",
    production: Number(row.totalProduction) || 0,
    productivity: Number(row.productivityPercentage) || 0,
  }));

  const trend: ProductivityTrendPoint[] = trendDates.flatMap((day, index) => {
    const result = trendQueries[index]?.data;
    const value = result ? averageProductivity(result.rows) : null;
    return value === null ? [] : [{ date: shortDate(day), productivity: value }];
  });

  const distribution: WorkTypePerformance[] = workTypes.flatMap((workType, index) => {
    const result = workTypeQueries[index]?.data;
    if (!result) return [];
    const actual = result.rows.reduce((sum, row) => sum + (Number(row.totalProduction) || 0), 0);
    return [{ name: workType.name, actual, target: 0, productivity: averageProductivity(result.rows) ?? 0 }];
  });

  const totalProduction = rows.reduce((sum, row) => sum + (Number(row.totalProduction) || 0), 0);
  const topPerson = rows[0];
  const trendLoading = cellId !== "" && trendQueries.some((item) => item.isPending);
  const distributionLoading = workTypesQuery.isPending || (cellId !== "" && workTypeQueries.some((item) => item.isPending));
  const dateLabel = new Date(`${date}T12:00:00+05:30`).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <Box sx={{ minHeight: "100%", p: { xs: 1, md: 2 }, background: `radial-gradient(circle at 50% 0%, #102e68 0%, ${navy} 48%, #020a1d 100%)`, color: "#f5f8ff", borderRadius: 2, overflow: "hidden" }}>
      <Stack spacing={1.5}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1} sx={{ px: 1, py: 0.5, alignItems: { xs: "stretch", md: "center" }, justifyContent: "space-between" }}>
          <Box>
            <Typography sx={{ fontSize: { xs: 21, md: 27 }, fontWeight: 900 }}>▥ Daily Productivity Dashboard</Typography>
            <Typography sx={{ fontSize: 12, color: "#f4d36c", fontStyle: "italic" }}>Together We Achieve More</Typography>
          </Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
            <FormControl size="small" sx={{ minWidth: 125 }}>
              <Select<number | "">
                value={cellId}
                displayEmpty
                onChange={(event) => {
                  setCellId(event.target.value);
                }}
                sx={{
                  color: "#fff",
                  bgcolor: "#0b2453",
                  ".MuiOutlinedInput-notchedOutline": {
                    borderColor: "#4b9fff",
                  },
                  "& .MuiSvgIcon-root": {
                    color: "#fff",
                  },
                }}
              >
                <MenuItem value="" disabled>
                  Select Cell
                </MenuItem>

                {cells.map((cell) => (
                  <MenuItem key={cell.id} value={cell.id}>
                    {cell.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextDate value={date} onChange={setDate} />
            <Chip label={rankingQuery.isFetching ? "● Updating" : "● Live · 15s"} sx={{ color: "#65f58a", bgcolor: "#063b2a", fontWeight: 800 }} />
          </Stack>
        </Stack>

        {(cellsQuery.isError || workTypesQuery.isError || rankingQuery.isError) && (
          <Alert severity="error" sx={{ bgcolor: "#421b29", color: "#fff" }}>
            {getErrorMessage(cellsQuery.error ?? workTypesQuery.error ?? rankingQuery.error)}
          </Alert>
        )}

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", lg: "repeat(4,1fr)" }, gap: 1.5 }}>
          <KpiCard title="Idle Overall Time" value="—" caption="Attendance / idle-time data unavailable" icon={<AccessTimeRoundedIcon />} color="#0875d8" />
          <KpiCard title="Top Productivity" value={topProductivity === null ? "—" : `${topProductivity.toFixed(1)}%`} caption={topPerson ? topPerson.fullName : "No ranking data"} icon={<TrendingUpRoundedIcon />} color="#079b4b" />
          <KpiCard title="Avg Productivity" value={average === null ? "—" : `${average.toFixed(1)}%`} caption={`${rows.length} ranked Kariger(s)`} icon={<QueryStatsRoundedIcon />} color="#8d16c9" />
          <KpiCard title="Target Achievement" value="—" caption="Target aggregate not provided by API" icon={<GpsFixedRoundedIcon />} color="#c87508" />
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, .95fr) minmax(0, 1.05fr)" }, gap: 1.5 }}>
          <Podium people={topPeople.slice(0, 3)} />
          <Paper sx={{ ...panelSx, p: 1.5, minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ mb: 1.5, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
              <Typography sx={{ fontWeight: 900, fontSize: 18 }}>📈 Productivity Trend</Typography>
              <Stack direction="row" spacing={0.5}>
                {(["7 Days", "30 Days", "Custom"] as const).map((item) => (
                  <Button key={item} size="small" onClick={() => setRange(item)} variant={range === item ? "contained" : "outlined"} sx={{ minWidth: 0, px: 1.2, py: 0.3, borderRadius: 5, fontSize: 11, color: "#fff", borderColor: "#4d83bd", bgcolor: range === item ? "#0879df" : "transparent" }}>{item}</Button>
                ))}
              </Stack>
            </Stack>
            {range === "Custom" && <Typography sx={{ color: "#b9cce8", fontSize: 12, mb: 1 }}>Trend ending on selected date: {dateLabel}. Choose another date above to move the window.</Typography>}
            {trendLoading && !trend.length ? <Box sx={{ minHeight: 230, display: "grid", placeItems: "center" }}><CircularProgress size={28} sx={{ color: "#35caff" }} /></Box> : trend.length ? <ProductivityTrendChart data={trend} showTitle={false} /> : <Box sx={{ minHeight: 230, display: "grid", placeItems: "center" }}><Typography color="#b9cce8">No historical ranking data available for this period.</Typography></Box>}
          </Paper>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.25fr 1fr 0.85fr" }, gap: 1.5 }}>
          <Paper sx={{ ...panelSx, p: 1.5, minWidth: 0 }}>
            <Stack direction="row" sx={{ mb: 1, alignItems: "center", justifyContent: "space-between" }}>
              <Typography sx={{ fontWeight: 900, fontSize: 18 }}><EmojiEventsRoundedIcon sx={{ color: "#ffdf55", verticalAlign: "middle", mr: 0.5 }} />Live Rankings</Typography>
              <Typography sx={{ fontSize: 11, color: "#62ef78" }}>● {rankingQuery.isFetching ? "Updating" : "Live · 15 sec"}</Typography>
            </Stack>
            {cellId !== "" && rankingQuery.isPending ? <Box sx={{ py: 4, display: "grid", placeItems: "center" }}><CircularProgress size={26} sx={{ color: "#35caff" }} /></Box> : rows.length ? (
              <Box sx={{ overflowX: "auto" }}>
                <Table size="small" sx={{ minWidth: 410, "& th": { color: "#cfe4ff", borderColor: "rgba(90,151,220,.3)", fontSize: 11, fontWeight: 800 }, "& td": { color: "#fff", borderColor: "rgba(90,151,220,.22)", py: 0.8 } }}>
                  <TableHead><TableRow><TableCell>#</TableCell><TableCell>Employee</TableCell><TableCell>Production</TableCell><TableCell align="right">Productivity %</TableCell></TableRow></TableHead>
                  <TableBody>{rows.map((person, index) => <TableRow key={person.mainKarigerId} sx={{ bgcolor: index === 0 ? "rgba(255,190,35,.18)" : "transparent" }}>
                    <TableCell><Typography sx={{ fontWeight: 900 }}>{index === 0 ? "👑" : person.rank}</Typography></TableCell>
                    <TableCell><Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><Avatar sx={{ width: 27, height: 27, fontSize: 11, bgcolor: "#236b9c" }}>{person.fullName.split(" ").map((part) => part[0]).slice(0, 2).join("")}</Avatar><Box sx={{ minWidth: 0 }}><Typography noWrap sx={{ fontSize: 11, fontWeight: 700 }}>{person.fullName}</Typography><Typography sx={{ fontSize: 9, color: "#a9c5e8" }}>{person.employeeCode}</Typography></Box></Stack></TableCell>
                    <TableCell sx={{ minWidth: 100 }}><Stack spacing={0.4}><Box sx={{ height: 9, borderRadius: 8, bgcolor: "#122b51", overflow: "hidden", border: "1px solid #315783" }}><Box sx={{ height: "100%", width: `${totalProduction ? Math.max(0, Math.min(100, (Number(person.totalProduction) / Math.max(...rows.map((row) => Number(row.totalProduction) || 0), 1)) * 100)) : 0}%`, borderRadius: 8, background: ["#ffc928", "#08b9ed", "#40d75b", "#b54ce8", "#32c9ec", "#55d66d"][index % 6] }} /></Box><Typography sx={{ fontSize: 10, color: "#d7e8ff" }}>{numberText(person.totalProduction)}</Typography></Stack></TableCell>
                    <TableCell align="right"><Typography sx={{ fontSize: 11, fontWeight: 800 }}>{numberText(person.productivityPercentage)}%</Typography></TableCell>
                  </TableRow>)}</TableBody>
                </Table>
              </Box>
            ) : <Typography sx={{ py: 3, color: "#b9cce8", textAlign: "center" }}>{cellId === "" ? "Select a cell to view live production." : "No production imported for this cell and date."}</Typography>}
          </Paper>

          {distributionLoading && !distribution.length ? <Paper sx={{ ...panelSx, p: 1.5, minHeight: 220, display: "grid", placeItems: "center" }}><CircularProgress size={26} sx={{ color: "#35caff" }} /></Paper> : distribution.length ? <WorkTypeDistributionChart data={distribution} /> : <Paper sx={{ ...panelSx, p: 1.5, minHeight: 220, display: "grid", placeItems: "center" }}><Typography color="#b9cce8">No work-type production data for this date.</Typography></Paper>}

          <Paper sx={{ ...panelSx, p: 1.5 }}>
            <Stack direction="row" spacing={1} sx={{ mb: 1.5, alignItems: "center" }}><LightbulbRoundedIcon sx={{ color: "#ffdf55" }} /><Typography sx={{ fontWeight: 900, fontSize: 18 }}>Quick Insights</Typography></Stack>
            <Stack spacing={1.5}>
              {topPerson ? <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}><CheckCircleRoundedIcon sx={{ color: "#4ee878", fontSize: 21, mt: 0.1 }} /><Typography sx={{ fontSize: 13, lineHeight: 1.4 }}>{topPerson.fullName} is leading with {numberText(topPerson.productivityPercentage)}% productivity.</Typography></Stack> : <Typography sx={{ color: "#b9cce8", fontSize: 13 }}>No leading performer is available yet.</Typography>}
              {average !== null && <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}><CheckCircleRoundedIcon sx={{ color: "#4ee878", fontSize: 21, mt: 0.1 }} /><Typography sx={{ fontSize: 13, lineHeight: 1.4 }}>Average productivity across {rows.length} ranked Kariger(s) is {average.toFixed(1)}%.</Typography></Stack>}
              <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}><CheckCircleRoundedIcon sx={{ color: "#4ee878", fontSize: 21, mt: 0.1 }} /><Typography sx={{ fontSize: 13, lineHeight: 1.4 }}>Recorded production: {numberText(totalProduction)} across this cell.</Typography></Stack>
              <Typography sx={{ fontSize: 11, color: "#9ebce1" }}>Target achievement and idle-time insights require additional backend data.</Typography>
            </Stack>
          </Paper>
        </Box>

        <Paper sx={{ ...panelSx, px: 2, py: 1, borderColor: "rgba(244,197,72,.65)" }}>
          <Stack direction="row" sx={{ justifyContent: "space-around", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
            {["🏆  High Performance", "🤝  Team Success", "📈  Continuous Growth"].map((label) => <Typography key={label} sx={{ color: "#f4d36c", fontWeight: 900, fontSize: 13 }}>{label}</Typography>)}
          </Stack>
        </Paper>
        <Typography sx={{ textAlign: "right", fontSize: 10, color: "#91b7e7" }}>{dateLabel} · {selectedCell?.name ?? "Select a cell"} · {rankingQuery.data?.workName ?? "Combined productivity"}</Typography>
      </Stack>
    </Box>
  );
}
