import {
  Box,
  Dialog,
  DialogContent,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";

import { useState } from "react";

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
  getColor?: (value: number | null) => string;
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
    color: "#16A34A",
    getColor: (value) => {
      if (value === null || value === undefined) {
        return "#9CA3AF";
      }
      if (value >= 90) {
        return "#16A34A"; // Green
      }
      if (value >= 75) {
        return "#EAB308"; // Yellow
      }
      return "#DC2626"; // Red
    },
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
    title: "Loss / Excess",
    dataKey: "cash",
    unit: "₹",
    color: "#0d9488",
    getColor: (value) =>
      value != null && value >= 0
        ? "#058d17"
        : "#d11a1a",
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
  const [expandedChart, setExpandedChart] =
    useState<PerformanceMetric | null>(null);

  const sortedData = [...data].sort(
    (a, b) =>
      a.year - b.year ||
      a.id - b.id,
  );

  const selectedMetric = METRICS.find(
    (metric) => metric.dataKey === expandedChart,
  );

  return (
    <Stack spacing={2}>
      {/* Normal dashboard chart grid */}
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
            onDoubleClick={() =>
              setExpandedChart(metric.dataKey)
            }
            title="Double-click to view full screen"
            sx={{
              minWidth: 0,
              cursor: "zoom-in",
            }}
          >
            <PerformanceMetricChart
              {...metric}
              data={sortedData}
            />
          </Box>
        ))}
      </Box>

      {/* Full-screen chart dialog */}
      <Dialog
        fullScreen
        open={!!selectedMetric}
        onClose={() => setExpandedChart(null)}
        slotProps={{
          paper: {
            sx: {
              bgcolor: "background.default",
              display: "flex",
              flexDirection: "column",
            },
          },
        }}
      >
        {selectedMetric && (
          <>
            {/* Full-screen header */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                px: { xs: 2, md: 3 },
                py: 1.5,
                borderBottom: 1,
                borderColor: "divider",
                flexShrink: 0,
              }}
            >
              <Box>
                <Typography
                  variant="h5"
                  sx={{ fontWeight: 700 }}
                >
                  {selectedMetric.title} Performance
                </Typography>

                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Employee performance trends across selected periods
                </Typography>
              </Box>

              <IconButton
                onClick={() => setExpandedChart(null)}
                aria-label="Close full-screen chart"
              >
                <CloseIcon />
              </IconButton>
            </Box>

            {/* Full-screen chart content */}
            <DialogContent
              sx={{
                p: { xs: 1.5, md: 3 },
                flex: 1,
                minHeight: 0,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Box
                sx={{
                  width: "100%",
                  flex: 1,
                  minHeight: 0,
                }}
              >
                <PerformanceMetricChart
                  {...selectedMetric}
                  data={sortedData}
                  height="100%"
                />
              </Box>
            </DialogContent>
          </>
        )}
      </Dialog>
    </Stack>
  );
}