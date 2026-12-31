
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import {
  CalendarMonthRounded,
  DashboardRounded,
  ExpandMoreRounded,
} from "@mui/icons-material";

import {
  Avatar,
  Box,
  Chip,
  FormControl,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";

import DashboardSidebar from "../components/DashboardSidebar";

import DashboardKpiCards from "../components/DashboardKpiCards";
import LiveRankingsTable from "../components/LiveRankingsTable";
import ProductivityTrendChart from "../components/ProductivityTrendChart";
import QuickInsightsPanel from "../components/QuickInsightsPanel";
import TopPerformerPodium from "../components/TopPerformerPodium";
import WorkTypeDistributionChart from "../components/WorkTypeDistributionChart";

import { getExecutiveDashboardMock } from "../api/executiveDashboardApi";

import "../styles/executiveDashboard.styles.css";

const todayIso = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
};

const cellOptions = [
  { value: "all", label: "All Cells" },
  { value: "212", label: "Cell: 212" },
  { value: "214", label: "Cell: 214" },
  { value: "216", label: "Cell: 216" },
];

export default function ExecutiveProductivityDashboardPage() {
  const [cell, setCell] = useState("212");
  const [date, setDate] = useState(todayIso());
  const [range, setRange] = useState("7 Days");

  // MOCK DATA - Backend integration will be done later.
  const dashboardQuery = useQuery({
    queryKey: ["executive-productivity-dashboard-mock", cell],
    queryFn: () => getExecutiveDashboardMock(cell),
    staleTime: 60_000,
  });

  const data = dashboardQuery.data;

  // PRODUCTIVITY TREND DATA
  const trend = useMemo(() => {
    if (!data) return [];

    if (range === "7 Days") {
      return data.trend;
    }

    const count = range === "30 Days" ? 30 : 7;

    const last =
      data.trend[data.trend.length - 1]?.productivity ?? 98.5;

    return Array.from({ length: count }, (_, index) => {
      const day = new Date(`${date}T12:00:00`);

      day.setDate(day.getDate() - (count - index - 1));

      const progress = index / Math.max(count - 1, 1);
      const wave = Math.sin(index * 1.7) * 3.2;

      return {
        date: day.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "2-digit",
        }),
        productivity: Math.max(
          35,
          Math.min(100, last - (1 - progress) * 24 + wave),
        ),
      };
    });
  }, [data, date, range]);

  // LOADING STATE
  if (dashboardQuery.isPending) {
    return (
      <Box className="executive-dashboard-loading">
        Loading dashboard...
      </Box>
    );
  }

  // ERROR STATE
  if (dashboardQuery.isError || !data) {
    return (
      <Box className="executive-dashboard-loading">
        Unable to load dashboard data.
      </Box>
    );
  }

  return (
    <Box className="executive-dashboard">

      {/* =========================================
          LEFT SIDEBAR
      ========================================= */}

      <DashboardSidebar />

      {/* =========================================
          MAIN DASHBOARD
      ========================================= */}

      <Box className="executive-main">

        {/* HEADER */}
        <Box className="executive-header">

          {/* TITLE */}
          <Box className="executive-header-title">

            <DashboardRounded />

            <Box>
              <Typography>
                Daily Productivity Dashboard
              </Typography>

              <Typography>
                Together We Achieve More
              </Typography>
            </Box>

          </Box>

          {/* HEADER CONTROLS */}
          <Stack
            direction="row"
            spacing={1}
            className="executive-header-controls"
            sx={{
              alignItems: "center",
            }}
          >

            {/* CELL SELECTOR */}
            <FormControl size="small">
              <Select
                value={cell}
                onChange={(event) =>
                  setCell(event.target.value)
                }
                IconComponent={ExpandMoreRounded}
                className="executive-cell-select"
                aria-label="Select cell"
              >
                {cellOptions.map((option) => (
                  <MenuItem
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* DATE SELECTOR */}
            <Box className="executive-date-control">

              <CalendarMonthRounded />

              <input
                type="date"
                value={date}
                max={todayIso()}
                onChange={(event) =>
                  setDate(event.target.value)
                }
                aria-label="Reporting date"
              />

            </Box>

            {/* USER */}
            <Box className="executive-user">

              <Avatar>
                SA
              </Avatar>

              <Box>
                <Typography>
                  Super Admin
                </Typography>

                <Typography>
                  Administrator
                </Typography>
              </Box>

              <ExpandMoreRounded />

            </Box>

          </Stack>
        </Box>

        {/* =========================================
            DASHBOARD CONTENT
        ========================================= */}

        <Box className="executive-content">

          {/* TOOLBAR */}
          <Box className="executive-toolbar">

            <Chip
              label="● LIVE PREVIEW"
              className="executive-live-chip"
              size="small"
            />

          </Box>

          {/* KPI CARDS */}
          <Box className="executive-kpis">

            <DashboardKpiCards
              items={data.kpis}
            />

          </Box>

          {/* =====================================
              TOP PERFORMERS + PRODUCTIVITY TREND
          ===================================== */}

          <Box className="executive-middle-grid">

            {/* PODIUM */}
            <Box className="executive-podium-section">

              <Typography className="executive-section-title">
                🏅 Top Performers
              </Typography>

              <Box className="executive-podium">

                <TopPerformerPodium
                  employees={data.employees.slice(0, 3)}
                />

              </Box>

            </Box>

            {/* TREND */}
            <Box className="executive-trend">

              <ProductivityTrendChart
                data={trend}
                range={range}
                onRangeChange={setRange}
              />

            </Box>

          </Box>

          {/* =====================================
              BOTTOM DASHBOARD PANELS
          ===================================== */}

          <Box className="executive-bottom-grid">

            {/* LIVE RANKINGS */}
            <Box className="executive-rankings">

              <LiveRankingsTable
                employees={data.employees}
                updatedAt={data.lastUpdated}
              />

            </Box>

            {/* WORK TYPE DISTRIBUTION */}
            <Box className="executive-distribution">

              <WorkTypeDistributionChart
                items={data.workTypes}
              />

            </Box>

            {/* QUICK INSIGHTS */}
            <Box className="executive-insights">

              <QuickInsightsPanel
                items={data.insights}
              />

            </Box>

          </Box>

          {/* FOOTER */}
          <Box className="executive-footer">

            <span>
              🏆 High Performance
            </span>

            <span>
              🤝 Team Success
            </span>

            <span>
              📈 Continuous Growth
            </span>

          </Box>

        </Box>
      </Box>
    </Box>
  );
}
