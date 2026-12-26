
import {
  Box,
  Paper,
  Typography,
} from "@mui/material";

import type {
  OvertimeCalculationSummaryResponse,
} from "../types/overtimeCalculation.types";

import {
  duration,
  money,
} from "../utils/overtimeCalculationUtils";

// =========================================================
// COMPONENT PROPS
// =========================================================

interface Props {
  data?: OvertimeCalculationSummaryResponse;
}

// =========================================================
// SHARED GRID STYLES
// =========================================================

const gridSx = {
  display: "grid",
  gridTemplateColumns: {
    xs: "repeat(2, minmax(0, 1fr))",
    md: "repeat(4, minmax(0, 1fr))",
  },
  gap: 2,
};

// =========================================================
// OVERTIME CALCULATION SUMMARY
// =========================================================

export default function OvertimeCalculationSummaryCards({
  data,
}: Props) {

  // PRIMARY SUMMARY

  const summary = [
    {
      label: "Payable OT",
      value: duration(data?.totalPayableMinutes),
    },
    {
      label: "OT amount",
      value: money(data?.totalOvertimeAmount),
    },
    {
      label: "Records",
      value: data?.totalRecords,
    },
    {
      label: "Calculated",
      value: data?.calculatedRecords,
    },
  ];

  // PENDING CALCULATIONS

  const pending = [
    {
      label: "Attendance required",
      value: data?.pendingAttendance,
    },
    {
      label: "Verification required",
      value: data?.pendingVerification,
    },
    {
      label: "Salary required",
      value: data?.pendingSalary,
    },
    {
      label: "Recalculation pending",
      value: data?.pendingRecalculation,
    },
  ];

  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>

      {/* PRIMARY SUMMARY */}

      <Box sx={gridSx}>
        {summary.map(({ label, value }) => (
          <Box key={label} sx={{ minWidth: 0 }}>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {label}
            </Typography>

            <Typography
              variant="h5"
              sx={{
                fontWeight: 600,
                overflowWrap: "anywhere",
              }}
            >
              {value ?? "—"}
            </Typography>
          </Box>
        ))}
      </Box>

      {/* PENDING STATUS STRIP */}

      <Box
        sx={{
          ...gridSx,
          mt: 1.5,
          px: 1.5,
          py: 1,
          gap: 1,
          borderRadius: 1,
          backgroundColor: "action.hover",
        }}
      >
        {pending.map(({ label, value }) => (
          <Box
            key={label}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              flexWrap: "wrap",
            }}
          >
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {label}:
            </Typography>

            <Typography
              variant="body2"
              sx={{
                fontWeight: 600,
                color:
                  (value ?? 0) > 0
                    ? "warning.main"
                    : "text.primary",
              }}
            >
              {value ?? "—"}
            </Typography>
          </Box>
        ))}
      </Box>

    </Paper>
  );
}
