import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Typography,
} from "@mui/material";

import { useAttendanceDetails } from "../hooks/useEmployeeAttendance";

import {
  ATTENDANCE_STATUS_COLORS,
  ATTENDANCE_STATUS_LABELS,
  formatAttendanceDate,
  formatDuration,
  formatImportedAt,
  formatPunchTime,
} from "../utils/attendanceUtils";

interface AttendanceDetailsDialogProps {
  attendanceId: number | null;
  open: boolean;
  onClose: () => void;
}

interface DetailItemProps {
  label: string;
  value: string | number | null | undefined;
}

/**
 * Reusable attendance detail field.
 * Displays a fallback when the value is unavailable.
 */
function DetailItem({
  label,
  value,
}: DetailItemProps) {
  return (
    <Box>
      <Typography
        variant="caption"
        sx={{ color: "text.secondary" }}
      >
        {label}
      </Typography>

      <Typography
        variant="body1"
        sx={{
          fontWeight: 500,
          mt: 0.5,
        }}
      >
        {value ?? "—"}
      </Typography>
    </Box>
  );
}

export default function AttendanceDetailsDialog({
  attendanceId,
  open,
  onClose,
}: AttendanceDetailsDialogProps) {
  const { data, isLoading, isError } =
    useAttendanceDetails(attendanceId, open);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Attendance Details</DialogTitle>

      <Divider />

      <DialogContent>
        {/* Loading state */}

        {isLoading && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              p: 4,
            }}
          >
            <CircularProgress />
          </Box>
        )}

        {/* Error state */}

        {isError && (
          <Alert severity="error">
            Unable to retrieve attendance details.
          </Alert>
        )}

        {/* Employee attendance information */}

        {data && (
          <Box>
            {/* Employee information */}

            <Box sx={{ mb: 3 }}>
              <Typography
                component="h2"
                variant="h6"
                sx={{ fontWeight: 600 }}
              >
                {data.employeeName}
              </Typography>

              <Typography
                sx={{ color: "text.secondary" }}
              >
                {data.departmentName}
              </Typography>

              <Chip
                sx={{ mt: 1 }}
                size="small"
                label={ATTENDANCE_STATUS_LABELS[data.status]}
                color={ATTENDANCE_STATUS_COLORS[data.status]}
              />
            </Box>

            <Divider sx={{ mb: 3 }} />

            {/* Attendance details grid */}

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, 1fr)",
                },
                gap: 3,
              }}
            >
              <DetailItem
                label="Employee ID"
                value={data.employeeId}
              />

              <DetailItem
                label="Attendance Date"
                value={formatAttendanceDate(
                  data.attendanceDate,
                )}
              />

              <DetailItem
                label="Check In"
                value={formatPunchTime(data.checkInTime)}
              />

              <DetailItem
                label="Check Out"
                value={formatPunchTime(data.checkOutTime)}
              />

              <DetailItem
                label="Punch Duration"
                value={formatDuration(data.workingMinutes)}
              />

              <DetailItem
                label="Imported By — User ID"
                value={data.importedBy}
              />

              <DetailItem
                label="Imported At"
                value={formatImportedAt(data.importedAt)}
              />
            </Box>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}