import { Box, Paper, Typography } from "@mui/material";
import type { OvertimeCalculationSummaryResponse } from "../types/overtimeCalculation.types";
import { duration, money } from "../utils/overtimeCalculationUtils";
export default function OvertimeCalculationSummaryCards({
  data,
}: {
  data?: OvertimeCalculationSummaryResponse;
}) {
  const cards = [
    ["Records", data?.totalRecords],
    ["Calculated", data?.calculatedRecords],
    ["Attendance required", data?.pendingAttendance],
    ["Verification required", data?.pendingVerification],
    ["Salary required", data?.pendingSalary],
    ["Recalculation pending", data?.pendingRecalculation],
    ["Payable OT", duration(data?.totalPayableMinutes)],
    ["OT amount", money(data?.totalOvertimeAmount)],
  ];
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))",
        gap: 2,
      }}
    >
      {cards.map(([label, value]) => (
        <Paper key={label} variant="outlined" sx={{ p: 2 }}>
          <Typography color="text.secondary" variant="body2">
            {label}
          </Typography>
          <Typography variant="h5">{value ?? "—"}</Typography>
        </Paper>
      ))}
    </Box>
  );
}
