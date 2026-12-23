import {
  Alert,
  Button,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

import {
  useAttendanceExport,
} from "../hooks/useEmployeeAttendance";

import {
  downloadAttendanceFile,
} from "../utils/attendanceUtils";

import type {
  AttendanceFilters as Filters,
} from "../types/attendanceTypes";

import AttendanceFilters, {
  type DepartmentOption,
} from "./AttendanceFilters";

interface AttendanceReportsTabProps {
  filters: Filters;
  departments?: DepartmentOption[];
  canExport: boolean;
  onFiltersChange: (filters: Filters) => void;
  onReset: () => void;
}

export default function AttendanceReportsTab({
  filters,
  departments = [],
  canExport,
  onFiltersChange,
  onReset,
}: AttendanceReportsTabProps) {
  const exportMutation = useAttendanceExport();

  // Validate the selected date range
  const invalidDateRange = Boolean(
    filters.fromDate &&
      filters.toDate &&
      filters.fromDate > filters.toDate,
  );

  // Generate and download the attendance Excel report
  async function handleExport() {
    if (
      !canExport ||
      invalidDateRange ||
      exportMutation.isPending
    ) {
      return;
    }

    try {
      const blob =
        await exportMutation.mutateAsync(filters);

      downloadAttendanceFile(blob);
    } catch {
      // Display the mutation error below.
    }
  }

  return (
    <Stack spacing={3}>
      {/* Reports section heading */}

      <Paper
        variant="outlined"
        sx={{
          p: 3,
          borderRadius: 2,
        }}
      >
        <Typography
          component="h2"
          variant="h6"
          sx={{
            mb: 1,
            fontWeight: 600,
          }}
        >
          Employee Attendance Reports
        </Typography>

        <Typography
          variant="body2"
          sx={{ color: "text.secondary" }}
        >
          Generate Excel reports using employee, department,
          attendance status and date-range filters.
        </Typography>
      </Paper>

      {/* Attendance report filters */}

      <AttendanceFilters
        filters={filters}
        departments={departments}
        onChange={onFiltersChange}
        onReset={onReset}
      />

      {/* Date validation warning */}

      {invalidDateRange && (
        <Alert severity="warning">
          From date cannot be later than to date.
        </Alert>
      )}

      {/* Permission validation warning */}

      {!canExport && (
        <Alert severity="warning">
          You do not have permission to export attendance.
        </Alert>
      )}

      {/* Export error message */}

      {exportMutation.isError && (
        <Alert severity="error">
          Unable to export attendance records.
        </Alert>
      )}

      {/* Excel report download section */}

      <Paper
        variant="outlined"
        sx={{
          p: 3,
          borderRadius: 2,
        }}
      >
        <Stack
          spacing={2}
          sx={{
            alignItems: "flex-start",
          }}
        >
          <Typography
            variant="subtitle1"
            sx={{ fontWeight: 600 }}
          >
            Attendance Excel Report
          </Typography>

          <Typography
            variant="body2"
            sx={{ color: "text.secondary" }}
          >
            Download attendance records matching the
            selected filters.
          </Typography>

          <Button
            variant="contained"
            startIcon={<FileDownloadOutlinedIcon />}
            disabled={
              !canExport ||
              invalidDateRange ||
              exportMutation.isPending
            }
            onClick={() => void handleExport()}
          >
            {exportMutation.isPending
              ? "Generating..."
              : "Download Excel"}
          </Button>
        </Stack>
      </Paper>
    </Stack>
  );
}