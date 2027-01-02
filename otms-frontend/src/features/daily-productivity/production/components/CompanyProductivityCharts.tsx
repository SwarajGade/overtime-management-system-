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
import { Box, CircularProgress, Paper, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import DonutLargeRoundedIcon from "@mui/icons-material/DonutLargeRounded";
import type { ProductivityTrendPoint, WorkTypePerformance } from "../types/companyProductivity.types";

const panelSx = {
  background: "linear-gradient(145deg, #071a42 0%, #061332 100%)",
  border: "1px solid rgba(48,150,255,.72)",
  boxShadow: "0 0 14px rgba(0,132,255,.20), inset 0 0 18px rgba(20,100,210,.08)",
  color: "#f4f8ff",
  borderRadius: 2.5,
};

export function ProductivityTrendChart({ data, showTitle = true, actions, loading = false, emptyMessage = "No historical ranking data is available for this period." }: { data: ProductivityTrendPoint[]; showTitle?: boolean; actions?: ReactNode; loading?: boolean; emptyMessage?: string }) {
  return (
    <Paper sx={{ ...panelSx, p: 2, height: "100%" }}>
      {(showTitle || actions) && (
        <Stack direction="row" spacing={1} sx={{ mb: 1.5, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
          {showTitle && <Typography sx={{ fontWeight: 800, fontSize: 18 }}>📈 Productivity Trend</Typography>}
          {actions}
        </Stack>
      )}
      {loading ? (
        <Box sx={{ minHeight: 230, display: "grid", placeItems: "center" }}><CircularProgress size={28} sx={{ color: "#35caff" }} /></Box>
      ) : data.length ? (
        <Box sx={{ height: 230, width: "100%" }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 12, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="productivityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#13baff" stopOpacity={0.55} />
                  <stop offset="95%" stopColor="#13baff" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(125,180,255,.26)" vertical />
              <XAxis dataKey="date" interval="preserveStartEnd" tick={{ fill: "#d9e9ff", fontSize: 11 }} axisLine={{ stroke: "#4c7fb7" }} tickLine={false} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: "#d9e9ff", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#071a42", border: "1px solid #299cff", borderRadius: 8, color: "#fff" }} formatter={(v) => [`${Number(v).toFixed(1)}%`, "Productivity"]} />
              <Area type="monotone" dataKey="productivity" stroke="#35caff" strokeWidth={3} fill="url(#productivityFill)" activeDot={{ r: 6, fill: "#ffe16b", stroke: "#fff" }} dot={{ r: 3.5, fill: "#42d5ff", stroke: "#fff", strokeWidth: 1 }}>
                <LabelList dataKey="productivity" position="top" formatter={(value) => `${Number(value).toFixed(1)}%`} fill="#eaf6ff" fontSize={10} fontWeight={700} />
              </Area>
              {data.length > 0 && <ReferenceDot x={data[data.length - 1].date} y={data[data.length - 1].productivity} r={6} fill="#ffe16b" stroke="#ffffff" strokeWidth={2} />}
            </AreaChart>
          </ResponsiveContainer>
        </Box>
      ) : (
        <Box sx={{ minHeight: 230, display: "grid", placeItems: "center", px: 2 }}>
          <Typography sx={{ color: "#b9cce8", textAlign: "center", fontSize: 13 }}>{emptyMessage}</Typography>
        </Box>
      )}
    </Paper>
  );
}

const pieColors = ["#13b9f4", "#42dc58", "#ff9e00", "#a43bea"];

export function WorkTypeDistributionChart({ data }: { data: WorkTypePerformance[] }) {
  const total = data.reduce((sum, item) => sum + item.actual, 0);
  return (
    <Paper sx={{ ...panelSx, p: 2, height: "100%" }}>
      <Stack direction="row" spacing={0.75} sx={{ mb: 1, alignItems: "center" }}>
        <DonutLargeRoundedIcon sx={{ color: "#ffdf55", fontSize: 21 }} />
        <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Work Type Distribution</Typography>
      </Stack>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: "center" }}>
        <Box sx={{ width: { xs: "100%", sm: "55%" }, height: 190, position: "relative" }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="actual" nameKey="name" innerRadius={54} outerRadius={82} paddingAngle={2} stroke="none">
                {data.map((item, index) => <Cell key={item.name} fill={pieColors[index % pieColors.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "#071a42", border: "1px solid #299cff", borderRadius: 8, color: "#fff" }} />
            </PieChart>
          </ResponsiveContainer>
          <Box sx={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
            <Typography sx={{ fontSize: 23, fontWeight: 900 }}>{total ? "100%" : "0%"}</Typography>
            <Typography sx={{ fontSize: 12, color: "#c5d8f5" }}>Total</Typography>
          </Box>
        </Box>
        <Stack spacing={1.1} sx={{ flex: 1, width: "100%" }}>
          {data.map((item, index) => {
            const share = total ? (item.actual / total) * 100 : 0;
            return <Stack key={item.name} direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: pieColors[index % pieColors.length], flexShrink: 0 }} />
              <Typography sx={{ flex: 1, fontSize: 12 }}>{item.name}</Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 700 }}>{share.toFixed(1)}%</Typography>
            </Stack>;
          })}
        </Stack>
      </Stack>
    </Paper>
  );
}
