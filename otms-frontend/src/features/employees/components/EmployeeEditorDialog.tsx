import {
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    MenuItem,
    Stack,
    TextField
} from "@mui/material";
import type { FormEventHandler } from "react";
import { getErrorMessage } from "../../../utils/errorUtils";
import type { DepartmentOption, Editor, Employee, EmployeeDesignation, EmployeeShift } from "../EmployeesPage";

const workTypes = ["Ghat", "Tzeira", "Buffing", "Teans", "Bandini", "Stone", "Stone Entry", "Stone Sorting", "Stone Minusing"];
const isKarigerDesignation = (value: string) => ["Kariger", "Main Kariger", "Sub Kariger"].includes(value);
const employeeSelectMenuProps = {
  slotProps: { paper: { sx: { maxHeight: 240, overflowY: "auto" as const, "& .MuiMenuItem-root": { minHeight: 36 } } } },
};

interface Props {
  editor: Editor;
  current: Employee | null;
  choices: DepartmentOption[];
  departments: { isFetching: boolean };
  designations: { data?: EmployeeDesignation[] };
  shifts: { data?: EmployeeShift[] };
  mainKarigers: { data?: Employee[] };
  designation: string;
  setDesignation: (value: string) => void;
  isMainKariger: boolean;
  setIsMainKariger: (value: boolean) => void;
  mainDepartment: string;
  setMainDepartment: (value: string) => void;
  canViewSalary: boolean;
  today: string;
  save: { isPending: boolean; isError: boolean; error: unknown };
  submit: FormEventHandler<HTMLFormElement>;
  onClose: () => void;
}

export default function EmployeeEditorDialog({
  editor,
  current,
  choices,
  departments,
  designations,
  shifts,
  mainKarigers,
  designation,
  setDesignation,
  isMainKariger,
  setIsMainKariger,
  mainDepartment,
  setMainDepartment,
  canViewSalary,
  today,
  save,
  submit,
  onClose,
}: Props) {
  const needsDepartment = editor.mode !== "edit";
  const departmentField = (
    <TextField select label="Department" name="departmentId" defaultValue="" required
      onChange={(event) => setMainDepartment(String(event.target.value))}
      disabled={!choices.length} helperText={choices.length ? undefined :
        departments.isFetching ? "Loading departments…" : "No eligible active departments."}>
      <MenuItem value="" disabled>Select a department</MenuItem>
      {choices.map((option) =>
        <MenuItem key={option.id} value={option.id}>{option.name} ({option.code})</MenuItem>)}
    </TextField>
  );
  return (
    <Dialog open fullWidth maxWidth="sm" onClose={onClose}>
      <form onSubmit={submit}>
        <DialogTitle>{editor.mode === "create" ? "Add Employee" :
          editor.mode === "edit" ? "Edit Employee" : "Transfer Employee"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {save.isError && <Alert severity="error">{getErrorMessage(save.error)}</Alert>}
            {editor.mode !== "transfer" && (
              <>
                <TextField label="Employee code" name="employeeCode" required disabled={!!current}
                  defaultValue={current?.employeeCode ?? ""}
                  slotProps={{ htmlInput: { pattern: "[A-Za-z0-9_\\-]{2,30}", maxLength: 30 } }} />
                <TextField label="Full name" name="fullName" required defaultValue={current?.fullName ?? ""}
                  slotProps={{ htmlInput: { maxLength: 150, pattern: ".*\\S.*" } }} />
                {editor.mode === "create" && departmentField}
                <TextField select label="Designation" name="designation" value={designation}
                  slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true, renderValue: (value) => String(value || "Not available"), MenuProps: employeeSelectMenuProps } }}
                  onChange={(event) => { setDesignation(event.target.value); setIsMainKariger(false); }}>
                  <MenuItem value="">Not available</MenuItem>
                  {(designations.data ?? []).filter((item) => item.active).map((item) =>
                    <MenuItem key={item.id} value={item.name}>{item.name}</MenuItem>)}
                  {designation && !(designations.data ?? []).some((item) => item.active && item.name === designation) &&
                    <MenuItem value={designation}>{designation}</MenuItem>}
                </TextField>
                {isKarigerDesignation(designation) &&
                  <TextField select label="Work type" name="workType" defaultValue={current?.workType ?? ""}
                    slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true, renderValue: (value) => String(value || "Not available"), MenuProps: employeeSelectMenuProps } }}>
                    <MenuItem value="">Not available</MenuItem>
                    {workTypes.map(type => <MenuItem key={type} value={type}>{type}</MenuItem>)}
                    {current?.workType && !workTypes.includes(current.workType) &&
                      <MenuItem value={current.workType}>{current.workType}</MenuItem>}
                  </TextField>}
                <TextField label="Joining date (optional)" name="joiningDate" type="date"
                  defaultValue={current?.joiningDate ?? ""}
                  slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today } }} />
                {isKarigerDesignation(designation) &&
                  <TextField select label="Kariger type" name="mainKariger" value={isMainKariger ? "true" : "false"}
                    onChange={(event) => setIsMainKariger(event.target.value === "true")}>
                    <MenuItem value="true">Main Kariger</MenuItem>
                    <MenuItem value="false">Sub Kariger</MenuItem>
                  </TextField>}
                {isKarigerDesignation(designation) && !isMainKariger && <TextField select label="Assign to Main Kariger" name="mainKarigerId"
                  defaultValue={current?.mainKarigerId ?? ""} key={`${current?.id ?? "new"}-${mainDepartment}`}>
                  <MenuItem value="">Unassigned</MenuItem>
                  {(mainKarigers.data ?? []).filter((item) => item.id !== current?.id).map((item) =>
                    <MenuItem key={item.id} value={item.id}>{item.fullName} ({item.employeeCode})</MenuItem>)}
                </TextField>}
                <TextField select label="Shift" name="shiftId" defaultValue={current?.shiftId ??
                  shifts.data?.find((item) => item.code === "GENERAL")?.id ?? ""}
                  key={`${current?.id ?? "new"}-${shifts.data?.length ?? 0}`}
                  helperText="Choose an active shift. General shift is the default.">
                  {(shifts.data ?? []).filter((item) => item.active || item.id === current?.shiftId)
                    .map((item) => <MenuItem key={item.id} value={item.id}>
                      {item.name} ({item.startTime.slice(0, 5)}–{item.endTime.slice(0, 5)})
                      {!item.active && " · Inactive"}
                    </MenuItem>)}
                </TextField>
                <TextField label="OT grace period (minutes)" name="overtimeGraceMinutes" type="number" required
                  defaultValue={current?.overtimeGraceMinutes ?? 60}
                  helperText="Time after the shift ends before this employee qualifies for OT."
                  slotProps={{ htmlInput: { min: 0, max: 1440, step: 1 } }} />
                {canViewSalary && <TextField label="Monthly salary (INR)" name="monthlySalaryInr" type="number"
                  defaultValue={current?.monthlySalaryInr ?? ""}
                  slotProps={{ htmlInput: { min: 0, max: 9999999999.99, step: "0.01" } }} />}
                <TextField label="Phone number (optional)" name="phoneNumber" type="tel" defaultValue={current?.phoneNumber ?? ""}
                  slotProps={{ htmlInput: { pattern: "\\+?[0-9]{10,15}" } }} />
                <TextField label="Email (optional)" name="email" type="email" defaultValue={current?.email ?? ""}
                  slotProps={{ htmlInput: { maxLength: 150 } }} />
              </>
            )}
            {editor.mode === "transfer" && departmentField}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={save.isPending} onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={save.isPending || (needsDepartment && !choices.length)}>
            {editor.mode === "transfer" ? "Transfer" : "Save"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
