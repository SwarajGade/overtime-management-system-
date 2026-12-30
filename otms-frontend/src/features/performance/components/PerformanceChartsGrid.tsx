import {
  Box,
  Stack,
  Typography,
} from "@mui/material";

import PerformanceMetricChart from "./PerformanceMetricChart";

import type {
  PerformanceChartRecord,
  PerformanceMetric,
} from "./PerformanceMetricChart";

interface Props {
  data: PerformanceChartRecord[];
}

interface MetricConfig {
  title: string;
  dataKey: PerformanceMetric;
  unit: string;
  color: string;
  chartType: "area" | "bar" | "line";
  target?: number;
}

const METRICS: MetricConfig[] = [
  {
    title: "Production",
    dataKey: "production",
    unit: "Grams",
    color: "#2563eb",
    chartType: "bar",
  },
  {
    title: "Efficiency",
    dataKey: "efficiency",
    unit: "%",
    color: "#16a34a",
    chartType: "area",
    target: 100,
  },
  {
    title: "Day Average",
    dataKey: "dayAverage",
    unit: "Grams / Day",
    color: "#0891b2",
    chartType: "area",
  },

  {
    title: "Cost Per Gram",
    dataKey: "costPerGram",
    unit: "₹ / Gram",
    color: "#9333ea",
    chartType: "line",
  },
  {
    title: "Cash",
    dataKey: "cash",
    unit: "₹",
    color: "#0d9488",
    chartType: "bar",
  },
  {
    title: "Absenteeism",
    dataKey: "absenteeism",
    unit: "Days",
    color: "#dc2626",
    chartType: "bar",
  },
];

export default function PerformanceChartsGrid({
  data,
}: Props) {
  const sortedData = [...data].sort(
    (a, b) =>
      a.year - b.year ||
      a.id - b.id,
  );
  // const sortedData = [...data].sort(
  //   (a, b) =>
  //     a.year - b.year ||
  //     a.month - b.month,
  // );

  return (
    <Stack spacing={2}>
      {/* Compact section heading */}
      <Box>
        <Typography
          variant="h6"
          sx={{ fontWeight: 700 }}
        >
          Performance Overview
        </Typography>

        <Typography
          variant="caption"
          color="text.secondary"
        >
          Employee performance trends across selected periods
        </Typography>
      </Box>

      {/* Responsive chart grid */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(2, minmax(0, 1fr))",
            xl: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2,
          alignItems: "stretch",
        }}
      >
        {METRICS.map((metric) => (
          <Box
            key={metric.dataKey}
            sx={{ minWidth: 0 }}
          >
            <PerformanceMetricChart
              {...metric}
              data={sortedData}
            />
          </Box>
        ))}
      </Box>
    </Stack>
  );
}