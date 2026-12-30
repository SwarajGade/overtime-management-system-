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
    title: "Day Average",
    dataKey: "dayAverage",
    unit: "Grams / Day",
    color: "#0891b2",
    chartType: "area",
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
      a.month - b.month,
  );

  return (
    <Stack spacing={3}>
      <Box>
        <Typography
          variant="h5"
          sx={{ fontWeight: 700 }}
        >
          Performance Overview
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 0.5 }}
        >
          Analyse employee production, efficiency,
          cost and attendance trends.
        </Typography>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(2, minmax(0, 1fr))",
          },
          gap: 3,
        }}
      >
        {METRICS.map((metric) => (
          <PerformanceMetricChart
            key={metric.dataKey}
            {...metric}
            data={sortedData}
          />
        ))}
      </Box>
    </Stack>
  );
}