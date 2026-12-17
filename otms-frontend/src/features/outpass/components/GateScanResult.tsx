import {
  Alert,
  Chip,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import type { OutpassRequest } from "../flowApi";

interface GateScanResultProps {
  result: OutpassRequest;
}

const dateTimeFormatter =
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

function formatTime(value: string | null) {

  return value
    ? dateTimeFormatter.format(new Date(value))
    : "—";
}

export default function GateScanResult({
  result,
}: GateScanResultProps) {

  const completed = result.status === "COMPLETED";

  const successMessage = result.inAt
    ? "Entry recorded successfully"
    : "Exit recorded successfully";

  const rows = [
    ["Employee Code", result.employeeCode],
    ["Employee Name", result.employeeName],
    ["Department", result.departmentName],
    ["Pass Type", result.passTypeName],
    [
      "Allowed Duration",
      result.allowedMinutes == null
        ? "Not specified"
        : `${result.allowedMinutes} minutes`,
    ],
    ["OUT Time", formatTime(result.outAt)],
    ["IN Time", formatTime(result.inAt)],
    [
      "Expected Return",
      formatTime(result.expectedReturnAt),
    ],
    [
      "Actual Duration",
      result.actualMinutes == null
        ? "—"
        : `${result.actualMinutes} minutes`,
    ],
    [
      "Overdue",
      result.overdueMinutes == null
        ? "—"
        : `${result.overdueMinutes} minutes`,
    ],
  ];

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>

      <Stack spacing={2}>

        <Alert severity="success">
          {successMessage}
        </Alert>

        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            flexWrap: "wrap",
          }}
        >

          <Typography variant="h6">
            {result.employeeName}
          </Typography>

          <Chip
            label={result.status}
            color={
              completed ? "success" : "warning"
            }
          />

        </Stack>

        <Divider />

        {rows.map(([label, value]) => (

          <Stack
            key={label}
            direction="row"
            sx={{
              justifyContent: "space-between",
              gap: 2,
            }}
          >

            <Typography color="text.secondary">
              {label}
            </Typography>

            <Typography sx={{
              fontWeight: 600,
              textAlign: "right",
              overflowWrap: "anywhere",
            }}>
              {value}
            </Typography>

          </Stack>

        ))}

        {result.overdueMinutes != null &&
          result.overdueMinutes > 0 && (

          <Alert severity="warning">
            Employee exceeded the permitted outing
            duration by {result.overdueMinutes} minutes.
          </Alert>

        )}

      </Stack>

    </Paper>
  );
}