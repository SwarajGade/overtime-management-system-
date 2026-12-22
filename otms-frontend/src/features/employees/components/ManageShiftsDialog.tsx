import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { getErrorMessage } from "../../../utils/errorUtils";
import type { EmployeeShift } from "../EmployeesPage";

interface Props {
  shiftsOpen: boolean;
  setShiftsOpen: (value: boolean) => void;
  shifts: { data?: EmployeeShift[]; isError: boolean; error: unknown };
  saveShift: { isError: boolean; error: unknown; isPending: boolean; mutate: () => void };
  changeShiftStatus: { isError: boolean; error: unknown; isPending: boolean; mutate: (item: EmployeeShift) => void };
  shiftEditor: EmployeeShift | null;
  setShiftEditor: (value: EmployeeShift | null) => void;
  shiftCode: string;
  setShiftCode: (value: string) => void;
  shiftName: string;
  setShiftName: (value: string) => void;
  shiftStart: string;
  setShiftStart: (value: string) => void;
  shiftEnd: string;
  setShiftEnd: (value: string) => void;
}

export default function ManageShiftsDialog({
  shiftsOpen,
  setShiftsOpen,
  shifts,
  saveShift,
  changeShiftStatus,
  shiftEditor,
  setShiftEditor,
  shiftCode,
  setShiftCode,
  shiftName,
  setShiftName,
  shiftStart,
  setShiftStart,
  shiftEnd,
  setShiftEnd,
}: Props) {
  return (
    <Dialog open={shiftsOpen} fullWidth maxWidth="sm" onClose={() => setShiftsOpen(false)}>
      <DialogTitle>Manage Shifts</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Updating a shift changes its times for employees already assigned to it.
          </Typography>
          {shifts.isError && <Alert severity="error">{getErrorMessage(shifts.error)}</Alert>}
          {saveShift.isError && <Alert severity="error">{getErrorMessage(saveShift.error)}</Alert>}
          {changeShiftStatus.isError && <Alert severity="error">{getErrorMessage(changeShiftStatus.error)}</Alert>}
          <Stack direction="row" spacing={1}>
            <TextField label="Shift code" size="small" value={shiftEditor?.code ?? shiftCode}
              disabled={!!shiftEditor} onChange={(event) => setShiftCode(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 30 } }} />
            <TextField label="Shift name" size="small" fullWidth value={shiftName}
              onChange={(event) => setShiftName(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 100 } }} />
          </Stack>
          <Stack direction="row" spacing={1}>
            <TextField label="Start time" type="time" size="small" fullWidth value={shiftStart}
              slotProps={{ inputLabel: { shrink: true } }} onChange={(event) => setShiftStart(event.target.value)} />
            <TextField label="End time" type="time" size="small" fullWidth value={shiftEnd}
              slotProps={{ inputLabel: { shrink: true } }} onChange={(event) => setShiftEnd(event.target.value)} />
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" disabled={!shiftName.trim() || (!shiftEditor && !shiftCode.trim()) ||
              !shiftStart || !shiftEnd || shiftStart === shiftEnd || saveShift.isPending}
              onClick={() => saveShift.mutate()}>{shiftEditor ? "Save Changes" : "Add Shift"}</Button>
            {shiftEditor && <Button onClick={() => { setShiftEditor(null); setShiftCode(""); setShiftName(""); }}>
              Cancel Edit</Button>}
          </Stack>
          <Stack spacing={1} sx={{ maxHeight: 300, overflowY: "auto" }}>
            {(shifts.data ?? []).map((item) => <Stack key={item.id} direction="row" spacing={1}
              sx={{ alignItems: "center", justifyContent: "space-between" }}>
              <Typography>{item.name} ({item.startTime.slice(0, 5)}–{item.endTime.slice(0, 5)})
                {!item.active && " · Inactive"}</Typography>
              <Stack direction="row" spacing={0.5}>
                <Button size="small" onClick={() => {
                  setShiftEditor(item); setShiftName(item.name);
                  setShiftStart(item.startTime.slice(0, 5)); setShiftEnd(item.endTime.slice(0, 5));
                }}>Edit</Button>
                <Button size="small" disabled={item.code === "GENERAL" || changeShiftStatus.isPending}
                  onClick={() => changeShiftStatus.mutate(item)}>
                  {item.active ? "Deactivate" : "Activate"}</Button>
              </Stack>
            </Stack>)}
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions><Button onClick={() => setShiftsOpen(false)}>Close</Button></DialogActions>
    </Dialog>
  );
}
