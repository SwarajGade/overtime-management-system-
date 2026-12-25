import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Typography,
  Alert,
  CircularProgress,
} from "@mui/material";
import { useOvertimeCalculationDetails } from "../hooks/useOvertimeCalculationDetails";
import {
  duration,
  money,
  errorMessage,
} from "../utils/overtimeCalculationUtils";
export default function OvertimeCalculationDetailsDialog({
  id,
  onClose,
}: {
  id: number | null;
  onClose: () => void;
}) {
  const q = useOvertimeCalculationDetails(id);
  const r = q.data;
  return (
    <Dialog open={id !== null} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Overtime details</DialogTitle>
      <DialogContent>
        {q.isPending && <CircularProgress />}
        {q.isError && <Alert severity="error">{errorMessage(q.error)}</Alert>}
        {r && (
          <Stack spacing={1}>
            {!r.calculationCurrent && (
              <Alert severity="warning">No current payable result.</Alert>
            )}
            {Object.entries({
              Employee: `${r.employeeCode} - ${r.employeeName}`,
              Department: r.departmentName,
              Date: r.workDate,
              "Approved start": r.approvedOtStart,
              "Approved end": r.approvedOtEnd,
              "Check in": r.checkInTime,
              "Check out": r.checkOutTime,
              "Approved OT": duration(r.approvedOtMinutes),
              "Actual OT": r.calculationCurrent
                ? duration(r.completedOtMinutes)
                : "—",
              "Payable OT": r.calculationCurrent
                ? duration(r.payableOtMinutes)
                : "—",
              Salary: r.calculationCurrent ? money(r.monthlySalary) : "—",
              "Hourly rate": r.calculationCurrent ? money(r.hourlyRate) : "—",
              Amount: r.calculationCurrent ? money(r.otAmount) : "—",
              Status: r.status,
              Job: r.jobStatus,
              Reason: r.calculationReason,
            }).map(([k, v]) => (
              <Typography key={k}>
                <strong>{k}:</strong> {v ?? "—"}
              </Typography>
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
