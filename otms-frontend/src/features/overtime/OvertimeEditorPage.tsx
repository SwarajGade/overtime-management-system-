
import { useState, type FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import PageHeader from "../../components/common/PageHeader";
import { apiClient } from "../../services/apiClient";
import { getErrorMessage } from "../../utils/errorUtils";
import { getTodayDate } from "../../utils/dateUtils";
import { useAccess } from "../auth/hooks/useAccess";

import {
  readApi,
  readPages,
  type AssignedEmployee,
  type OvertimeRequest,
} from "./overtimeApi";

// ======================================================
// 1. CONFIGURATION
// ======================================================

const OT_CONFIG = {
  DEFAULT_HOURS: 1,
  HOUR_OPTIONS: [1, 2, 3, 4, 5, 6,7,8,9,10],
  MAX_EMPLOYEES: 100,
  MAX_REASON_LENGTH: 500,
  REQUESTS_PATH: "/overtime/requests",
};

const OT_API = {
  BASE: "/overtime",
  EMPLOYEES: "/employees/me",
  DETAIL: (id: number | string) => `/overtime/${id}`,
};

// ======================================================
// 2. TYPES AND INTERFACES
// ======================================================

interface OvertimeDetails {
  workDate: string;
  backdateReason: string;
  departmentId: number;
  hours: number;
  reason: string;
}

interface OvertimeEmployeePayload {
  employeeId: number;
  otStartTime: string;
  otEndTime: string;
  reason: string;
}

interface EmployeeTimeOverride { startTime: string; endTime: string }

interface OvertimePayload {
  departmentId: number;
  workDate: string;
  backdateReason: string;
  employees: OvertimeEmployeePayload[];
}

interface BackdatePolicy {
  today: string;
  normalBackdateDays: number;
  authorizedBackdateDays: number;
}

function daysBefore(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day - days)).toISOString().slice(0, 10);
}

interface EditorProps {
  draft?: OvertimeRequest;
}

interface EmployeeSelectionProps {
  employees: AssignedEmployee[];
  selectedIds: number[];
  hours: number;
  overrides: Record<number, EmployeeTimeOverride>;
  onTimeChange: (employeeId: number, value: EmployeeTimeOverride | null) => void;
  disabled: boolean;
  onToggle: (employeeId: number) => void;
  onToggleAll: (employeeIds: number[]) => void;
}

// ======================================================
// 3. TIME UTILITIES
// ======================================================

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
}

function minutesToTime(minutes: number): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(normalized % 60).padStart(2, "0")}`;
}

function defaultOtStart(employee: AssignedEmployee): string {
  return minutesToTime(timeToMinutes(employee.shiftEndTime.slice(0, 5)) + employee.overtimeGraceMinutes);
}

function calculateEndTime(startTime: string, hours: number): string {
  const startMinutes = timeToMinutes(
    startTime,
  );

  const totalMinutes =
    startMinutes + Math.round(hours * 60);

  const normalizedMinutes = totalMinutes % 1440;

  const endHour = Math.floor(normalizedMinutes / 60);

  const endMinute = normalizedMinutes % 60;

  return (
    `${String(endHour).padStart(2, "0")}:` +
    `${String(endMinute).padStart(2, "0")}`
  );
}

function calculateOvertimeHours(
  startTime: string,
  endTime: string,
): number {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);

  return ((end - start + 1440) % 1440) / 60;
}

function formatDisplayTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  const period = hours >= 12 ? "PM" : "AM";

  return (
    `${String(hours % 12 || 12).padStart(2, "0")}:` +
    `${String(minutes).padStart(2, "0")} ${period}`
  );
}

function isNextDay(startTime: string, hours: number): boolean {
  return (
    timeToMinutes(startTime) +
      Math.round(hours * 60) >=
    1440
  );
}

// ======================================================
// 4. INITIALIZATION UTILITIES
// ======================================================

function initializeOvertimeDetails(
  draft?: OvertimeRequest,
): OvertimeDetails {
  const firstEmployee = draft?.employees[0];

  const savedHours = firstEmployee
    ? calculateOvertimeHours(
        firstEmployee.otStartAt.slice(11, 16),
        firstEmployee.otEndAt.slice(11, 16),
      )
    : OT_CONFIG.DEFAULT_HOURS;

  return {
    workDate: draft?.workDate ?? getTodayDate(),
    backdateReason: draft?.backdateReason ?? "",

    departmentId: draft?.departmentId ?? 0,

    hours: OT_CONFIG.HOUR_OPTIONS.includes(savedHours)
      ? savedHours
      : OT_CONFIG.DEFAULT_HOURS,

    reason: firstEmployee?.reason ?? "",
  };
}

function initializeSelectedEmployees(
  draft?: OvertimeRequest,
): number[] {
  return [
    ...new Set(
      draft?.employees.map(
        ({ employeeId }) => employeeId,
      ) ?? [],
    ),
  ];
}

// Check whether an existing draft contains different
// timings or reasons for individual employees.

function initializeTimeOverrides(
  draft?: OvertimeRequest,
): Record<number, EmployeeTimeOverride> {
  if (!draft) {
    return {};
  }

  return Object.fromEntries(
    draft.employees.map((employee) => [
      employee.employeeId,
      {
        startTime: employee.otStartAt.slice(11, 16),
        endTime: employee.otEndAt.slice(11, 16),
      },
    ]),
  );
}

// ======================================================
// 5. DEPARTMENT AND EMPLOYEE UTILITIES
// ======================================================

function getDepartmentOptions(
  employees: AssignedEmployee[],
  draft?: OvertimeRequest,
): Map<number, string> {
  const departments = new Map(
    employees.map((employee) => [
      employee.departmentId,
      employee.departmentName,
    ]),
  );

  if (
    draft &&
    !departments.has(draft.departmentId)
  ) {
    departments.set(
      draft.departmentId,
      draft.departmentName,
    );
  }

  return departments;
}

function getDepartmentEmployees(
  employees: AssignedEmployee[],
  departmentId: number,
): AssignedEmployee[] {
  return employees
    .filter(
      (employee) =>
        employee.departmentId === departmentId,
    )
    .sort((a, b) =>
      a.fullName.localeCompare(b.fullName),
    );
}

function searchEmployees(
  employees: AssignedEmployee[],
  search: string,
): AssignedEmployee[] {
  const keyword = search.trim().toLowerCase();

  if (!keyword) {
    return employees;
  }

  return employees.filter((employee) =>
    `${employee.fullName} ${employee.employeeCode}`
      .toLowerCase()
      .includes(keyword),
  );
}

function getInvalidEmployeeIds(
  selectedIds: number[],
  employees: AssignedEmployee[],
): number[] {
  const eligibleIds = new Set(
    employees.map(({ id }) => id),
  );

  return selectedIds.filter(
    (id) => !eligibleIds.has(id),
  );
}

// ======================================================
// 6. PAYLOAD AND VALIDATION
// ======================================================

function buildOvertimePayload(
  details: OvertimeDetails,
  selectedIds: number[],
  overrides: Record<number, EmployeeTimeOverride>,
  employees: AssignedEmployee[],
): OvertimePayload {
  const byId = new Map(employees.map((employee) => [employee.id, employee]));

  return {
    departmentId: details.departmentId,

    workDate: details.workDate,
    backdateReason: details.backdateReason.trim(),

    employees: selectedIds.map((employeeId) => {
      const employee = byId.get(employeeId);
      const startTime = employee ? defaultOtStart(employee) : "";
      return ({
      employeeId,

      otStartTime: overrides[employeeId]?.startTime ?? startTime,

      otEndTime: overrides[employeeId]?.endTime ?? calculateEndTime(startTime, details.hours),

      reason: details.reason.trim(),
    }); }),
  };
}

function validateOvertime(
  details: OvertimeDetails,
  selectedIds: number[],
  overrides: Record<number, EmployeeTimeOverride>,
): string | null {
  if (!details.workDate) {
    return "Work date is required.";
  }

  if (!details.departmentId) {
    return "Please select a department.";
  }

  if (
    !OT_CONFIG.HOUR_OPTIONS.includes(details.hours)
  ) {
    return "Please select valid overtime hours.";
  }


  if (
    details.reason.trim().length >
    OT_CONFIG.MAX_REASON_LENGTH
  ) {
    return (
      `Reason cannot exceed ` +
      `${OT_CONFIG.MAX_REASON_LENGTH} characters.`
    );
  }

  if (!details.reason.trim()) {
    return "Overtime reason is required.";
  }

  if (!selectedIds.length) {
    return "Please select at least one employee.";
  }

  for (const id of selectedIds) {
    const time = overrides[id];
    if (time && (!/^\d{2}:\d{2}$/.test(time.startTime) || !/^\d{2}:\d{2}$/.test(time.endTime)
      || calculateOvertimeHours(time.startTime, time.endTime) <= 0)) {
      return "Each selected employee needs valid start and end times with a positive OT duration.";
    }
  }

  if (
    selectedIds.length > OT_CONFIG.MAX_EMPLOYEES
  ) {
    return (
      `Maximum ${OT_CONFIG.MAX_EMPLOYEES} ` +
      `employees are allowed.`
    );
  }

  return null;
}

// ======================================================
// 7. API METHODS
// ======================================================

async function saveOvertimeRequest(
  payload: OvertimePayload,
  draft?: OvertimeRequest,
): Promise<void> {
  if (draft) {
    await apiClient.put(
      OT_API.DETAIL(draft.id),
      payload,
    );

    return;
  }

  await apiClient.post(OT_API.BASE, payload);
}

// ======================================================
// 8. COMMON OVERTIME DETAILS COMPONENT
// ======================================================

function CommonOvertimeDetails({
  details,
  selectedEmployees,
  disabled,
  onChange,
}: {
  details: OvertimeDetails;
  selectedEmployees: AssignedEmployee[];
  disabled: boolean;
  onChange: (
    changes: Partial<OvertimeDetails>,
  ) => void;
}) {
  const starts = [...new Set(selectedEmployees.map(defaultOtStart))];
  const commonStart = starts.length === 1 ? starts[0] : null;
  const endTime = commonStart ? calculateEndTime(commonStart, details.hours) : null;

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Typography variant="h6">
          Overtime Details
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
        >
          These overtime details will apply to all
          selected employees. OT starts after each employee's shift end and grace period.
        </Typography>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
        >
          <TextField
            select
            required
            fullWidth
            label="Overtime Hours"
            value={details.hours}
            disabled={disabled}
            onChange={(event) =>
              onChange({
                hours: Number(event.target.value),
              })
            }
          >
            {OT_CONFIG.HOUR_OPTIONS.map((hours) => (
              <MenuItem key={hours} value={hours}>
                {hours} {hours === 1 ? "Hour" : "Hours"}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            fullWidth
            disabled
            label="Start time"
            value={commonStart ? formatDisplayTime(commonStart) : "Varies by employee shift"}
            slotProps={{
              input: { readOnly: true },
              inputLabel: { shrink: true },
            }}
          />

          <TextField
            fullWidth
            disabled
            label="End time"
            value={endTime ? formatDisplayTime(endTime) : "Varies by employee shift"}
            helperText={
              commonStart && isNextDay(commonStart, details.hours)
                ? "Next day"
                : commonStart ? "Same day" : "See employee times below"
            }
            slotProps={{
              input: { readOnly: true },
              inputLabel: { shrink: true },
            }}
          />
        </Stack>

        <TextField
          label="Overtime Reason"
          required
          fullWidth
          multiline
          minRows={2}
          value={details.reason}
          disabled={disabled}
          onChange={(event) =>
            onChange({
              reason: event.target.value,
            })
          }
          helperText={
            `${details.reason.length}/` +
            `${OT_CONFIG.MAX_REASON_LENGTH}`
          }
          slotProps={{
            htmlInput: {
              maxLength: OT_CONFIG.MAX_REASON_LENGTH,
            },
          }}
        />
      </Stack>
    </Paper>
  );
}

// ======================================================
// 9. EMPLOYEE SELECTION TABLE COMPONENT
// ======================================================

function EmployeeSelectionTable({
  employees,
  selectedIds,
  hours,
  overrides,
  onTimeChange,
  disabled,
  onToggle,
  onToggleAll,
}: EmployeeSelectionProps) {
  const [search, setSearch] = useState("");

  const filteredEmployees = searchEmployees(
    employees,
    search,
  );

  const selectedSet = new Set(selectedIds);

  const visibleEmployeeIds = filteredEmployees.map(
    ({ id }) => id,
  );

  const visibleSelectedCount =
    visibleEmployeeIds.filter(
      (id) => selectedSet.has(id),
    ).length;

  const allSelected =
    visibleEmployeeIds.length > 0 &&
    visibleSelectedCount === visibleEmployeeIds.length;

  const partiallySelected =
    visibleSelectedCount > 0 && !allSelected;

  const selectionLimitReached =
    selectedIds.length >= OT_CONFIG.MAX_EMPLOYEES;

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Stack
          direction="row"
          sx={{
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography variant="h6">
            Select Employees
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            {selectedIds.length} / {employees.length}
            {" "}selected
          </Typography>
        </Stack>

        <TextField
          fullWidth
          size="small"
          label="Search employees"
          placeholder="Employee name or code"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />

        {selectionLimitReached && (
          <Alert severity="info">
            Maximum {OT_CONFIG.MAX_EMPLOYEES}
            {" "}employees can be selected.
          </Alert>
        )}

        <TableContainer sx={{ maxHeight: 450 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={partiallySelected}
                    disabled={
                      disabled ||
                      !visibleEmployeeIds.length ||
                      (
                        selectionLimitReached &&
                        !visibleSelectedCount
                      )
                    }
                    onChange={() =>
                      onToggleAll(visibleEmployeeIds)
                    }
                    slotProps={{
                      input: {
                        "aria-label":
                          "Select all visible employees",
                      },
                    }}
                  />
                </TableCell>

                <TableCell>Employee Code</TableCell>

                <TableCell>Employee Name</TableCell>

                <TableCell>OT Start</TableCell>
                <TableCell>OT End</TableCell>
                <TableCell align="right">OT Hours</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredEmployees.map((employee) => {
                const checked = selectedSet.has(
                  employee.id,
                );
                const override = overrides[employee.id];
                const startTime = override?.startTime ?? defaultOtStart(employee);
                const endTime = override?.endTime ?? calculateEndTime(startTime, hours);

                return (
                  <TableRow
                    key={employee.id}
                    hover
                    selected={checked}
                  >
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={checked}
                        disabled={
                          disabled ||
                          (
                            selectionLimitReached &&
                            !checked
                          )
                        }
                        onChange={() =>
                          onToggle(employee.id)
                        }
                        slotProps={{
                          input: {
                            "aria-label":
                              `Select ${employee.fullName}`,
                          },
                        }}
                      />
                    </TableCell>

                    <TableCell>
                      {employee.employeeCode}
                    </TableCell>

                    <TableCell>
                      {employee.fullName}
                    </TableCell>

                    <TableCell>{checked ? <TextField type="time" size="small"
                      aria-label={`OT start for ${employee.fullName}`} value={startTime} disabled={disabled}
                      onChange={event => onTimeChange(employee.id, { startTime: event.target.value, endTime })} /> : "—"}</TableCell>
                    <TableCell>{checked ? <TextField type="time" size="small"
                      aria-label={`OT end for ${employee.fullName}`} value={endTime} disabled={disabled}
                      onChange={event => onTimeChange(employee.id, { startTime, endTime: event.target.value })} /> : "—"}</TableCell>
                    <TableCell align="right">{checked ? <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                      <Typography variant="body2">{calculateOvertimeHours(startTime, endTime).toFixed(2)} hrs</Typography>
                      {override && <Button size="small" disabled={disabled} onClick={() => onTimeChange(employee.id, null)}>Reset</Button>}
                    </Stack> : "—"}</TableCell>
                  </TableRow>
                );
              })}

              {!filteredEmployees.length && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    align="center"
                  >
                    No employees found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Typography
          variant="caption"
          color="text.secondary"
        >
          Select All applies to the employees currently
          visible in the table.
        </Typography>
      </Stack>
    </Paper>
  );
}

// ======================================================
// 10. OVERTIME SUMMARY COMPONENT
// ======================================================

function OvertimeSummary({
  employeeCount,
  hours,
}: {
  employeeCount: number;
  hours: number;
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        bgcolor: "action.hover",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={3}
        sx={{ justifyContent: "space-between" }}
      >
        <Box>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Selected Employees
          </Typography>

          <Typography variant="h5">
            {employeeCount}
          </Typography>
        </Box>

        <Box>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Average OT Per Employee
          </Typography>

          <Typography variant="h5">
            {hours.toFixed(2)} hrs
          </Typography>
        </Box>

        <Box>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Total OT Hours
          </Typography>

          <Typography variant="h5">
            {(employeeCount * hours).toFixed(2)} hrs
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

// ======================================================
// 11. MAIN PAGE
// ======================================================

export default function OvertimeEditorPage() {
  const { id } = useParams();

  const draft = useQuery({
    queryKey: ["overtime", "detail", id],

    enabled: !!id,

    queryFn: ({ signal }) =>
      readApi<OvertimeRequest>(
        OT_API.DETAIL(id!),
        signal,
      ),
  });

  if (id && draft.isError) {
    return (
      <Alert severity="error">
        {getErrorMessage(draft.error)}
      </Alert>
    );
  }

  if (id && !draft.data) {
    return <Typography>Loading draft…</Typography>;
  }

  if (id && draft.data?.status !== "DRAFT") {
    return (
      <Alert severity="warning">
        Only drafts can be edited.
      </Alert>
    );
  }

  return (
    <Editor
      key={id ?? "new"}
      draft={id ? draft.data : undefined}
    />
  );
}

// ======================================================
// 12. EDITOR COMPONENT
// ======================================================

function Editor({ draft }: EditorProps) {
  const navigate = useNavigate();
  const access = useAccess();
  const canSave = access.data?.permissions.includes(
    draft ? "OT_REQUEST_UPDATE" : "OT_REQUEST_CREATE") ?? false;
  const returnPath = access.data?.permissions.includes("OT_REQUEST_VIEW")
    ? OT_CONFIG.REQUESTS_PATH : "/my-employees";

  const client = useQueryClient();

  // --------------------------------------------------
  // State
  // --------------------------------------------------

  const [details, setDetails] =
    useState<OvertimeDetails>(
      () => initializeOvertimeDetails(draft),
    );

  const [selectedIds, setSelectedIds] =
    useState<number[]>(
      () => initializeSelectedEmployees(draft),
    );

  const [timeOverrides, setTimeOverrides] = useState<Record<number, EmployeeTimeOverride>>(
    () => initializeTimeOverrides(draft),
  );

  const [validationError, setValidationError] =
    useState("");

  // --------------------------------------------------
  // Queries
  // --------------------------------------------------

  const employees = useQuery({
    queryKey: [
      "employees",
      "mine",
      "overtime-options",
    ],

    queryFn: ({ signal }) =>
      readPages<AssignedEmployee>(
        OT_API.EMPLOYEES,
        signal,
        { active: true },
      ),
  });

  const backdatePolicy = useQuery({
    queryKey: ["overtime", "backdate-policy"],
    queryFn: ({ signal }) => readApi<BackdatePolicy>("/overtime/backdate-policy", signal),
  });

  const permittedMinDate = backdatePolicy.data
    ? daysBefore(backdatePolicy.data.today,
        access.data?.permissions.includes("OT_REQUEST_BACKDATE_CREATE")
          ? backdatePolicy.data.authorizedBackdateDays
          : backdatePolicy.data.normalBackdateDays)
    : "";
  const dateChanged = !draft || details.workDate !== draft.workDate;
  const requiresBackdateReason = !!backdatePolicy.data &&
    details.workDate < daysBefore(backdatePolicy.data.today, backdatePolicy.data.normalBackdateDays);

  // --------------------------------------------------
  // Derived data
  // --------------------------------------------------

  const options = employees.data ?? [];

  const departments = getDepartmentOptions(
    options,
    draft,
  );

  const departmentEmployees =
    getDepartmentEmployees(
      options,
      details.departmentId,
    );

  const invalidEmployeeIds = getInvalidEmployeeIds(
    selectedIds,
    departmentEmployees,
  );

  // --------------------------------------------------
  // Save mutation
  // --------------------------------------------------

  const save = useMutation({
    mutationFn: (payload: OvertimePayload) =>
      saveOvertimeRequest(payload, draft),

    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({
          queryKey: ["overtime"],
        }),

        client.invalidateQueries({
          queryKey: ["dashboard"],
        }),
      ]);

      navigate(returnPath);
    },
  });

  // --------------------------------------------------
  // Common details handlers
  // --------------------------------------------------

  function updateDetails(
    changes: Partial<OvertimeDetails>,
  ) {
    setDetails((current) => ({
      ...current,
      ...changes,
    }));

    setValidationError("");
  }

  function handleDepartmentChange(
    departmentId: number,
  ) {
    updateDetails({ departmentId });

    setSelectedIds([]);
    setTimeOverrides({});
  }

  // --------------------------------------------------
  // Individual employee selection
  // --------------------------------------------------

  function handleToggleEmployee(employeeId: number) {
    if (
      !departmentEmployees.some(
        ({ id }) => id === employeeId,
      )
    ) {
      return;
    }

    setSelectedIds((current) => {
      if (current.includes(employeeId)) {
        return current.filter(
          (id) => id !== employeeId,
        );
      }

      if (
        current.length >= OT_CONFIG.MAX_EMPLOYEES
      ) {
        return current;
      }

      return [...current, employeeId];
    });

    setValidationError("");
  }

  // --------------------------------------------------
  // Select All / Deselect All
  // --------------------------------------------------

  function handleToggleAll(
    visibleEmployeeIds: number[],
  ) {
    setSelectedIds((current) => {
      const currentSet = new Set(current);

      const eligibleIds = new Set(
        departmentEmployees.map(({ id }) => id),
      );

      const visibleIds = visibleEmployeeIds.filter(
        (id) => eligibleIds.has(id),
      );

      const allSelected =
        visibleIds.length > 0 &&
        visibleIds.every(
          (id) => currentSet.has(id),
        );

      if (allSelected) {
        const visibleSet = new Set(visibleIds);

        return current.filter(
          (id) => !visibleSet.has(id),
        );
      }

      const remainingSlots = Math.max(
        0,
        OT_CONFIG.MAX_EMPLOYEES - current.length,
      );

      const newIds = visibleIds
        .filter((id) => !currentSet.has(id))
        .slice(0, remainingSlots);

      return [...current, ...newIds];
    });

    setValidationError("");
  }

  // --------------------------------------------------
  // Clear selections
  // --------------------------------------------------

  function handleClearSelection() {
    setSelectedIds([]);
    setTimeOverrides({});

    setValidationError("");
  }

  function handleRemoveInvalidEmployees() {
    const invalidSet = new Set(invalidEmployeeIds);

    setSelectedIds((current) =>
      current.filter(
        (id) => !invalidSet.has(id),
      ),
    );

    setValidationError("");
  }

  // --------------------------------------------------
  // Form submission
  // --------------------------------------------------

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      save.isPending ||
      !employees.isSuccess
    ) {
      return;
    }

    const error = validateOvertime(
      details,
      selectedIds,
      timeOverrides,
    );

    if (error) {
      setValidationError(error);

      return;
    }

    if (!backdatePolicy.data) {
      setValidationError("Work-date policy is unavailable. Refresh and try again.");
      return;
    }

    if (dateChanged && details.workDate < permittedMinDate) {
      setValidationError(`Work date must be ${permittedMinDate} or later for your permissions.`);
      return;
    }

    if (dateChanged && requiresBackdateReason && !details.backdateReason.trim()) {
      setValidationError("Enter a reason for registering this overtime late.");
      return;
    }

    if (invalidEmployeeIds.length) {
      setValidationError(
        "Remove employees who are no longer eligible.",
      );

      return;
    }

    setValidationError("");

    const payload = buildOvertimePayload(
      details,
      selectedIds,
      timeOverrides,
      departmentEmployees,
    );

    save.mutate(payload);
  }

  // --------------------------------------------------
  // Button state
  // --------------------------------------------------

  const isSaveDisabled =
    !canSave ||
    !details.workDate ||
    !details.departmentId ||
    !details.reason.trim() ||
    !selectedIds.length ||
    selectedIds.length > OT_CONFIG.MAX_EMPLOYEES ||
    !employees.isSuccess ||
    !backdatePolicy.isSuccess ||
    invalidEmployeeIds.length > 0 ||
    save.isPending;

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <>
      <PageHeader
        title={
          draft
            ? "Edit OT Draft"
            : "Create Overtime"
        }
      />

      <Paper
        component="form"
        onSubmit={handleSubmit}
        variant="outlined"
        sx={{ p: 2 }}
      >
        <Stack spacing={3}>

          {/* Error notifications */}

          {employees.isError && (
            <Alert severity="error">
              {getErrorMessage(employees.error)}
            </Alert>
          )}

          {save.isError && (
            <Alert severity="error">
              {getErrorMessage(save.error)}
            </Alert>
          )}

          {validationError && (
            <Alert
              severity="error"
              onClose={() => setValidationError("")}
            >
              {validationError}
            </Alert>
          )}

          {/* Work date and department */}

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
          >
            <TextField
              type="date"
              label="Work date"
              required
              fullWidth
              value={details.workDate}
              disabled={save.isPending}
              onChange={(event) =>
                updateDetails({
                  workDate: event.target.value,
                })
              }
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { min: draft && draft.workDate < permittedMinDate ? draft.workDate : permittedMinDate },
              }}
            />

            <TextField
              select
              fullWidth
              label="Department"
              value={details.departmentId}
              disabled={
                save.isPending ||
                !employees.isSuccess
              }
              onChange={(event) =>
                handleDepartmentChange(
                  Number(event.target.value),
                )
              }
            >
              <MenuItem value={0}>
                Select department
              </MenuItem>

              {[...departments].map(([id, name]) => (
                <MenuItem key={id} value={id}>
                  {name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          {backdatePolicy.isError && <Alert severity="error">{getErrorMessage(backdatePolicy.error)}</Alert>}
          {permittedMinDate && <Typography variant="body2" color="text.secondary">
            You can select work dates from {permittedMinDate} onward. Existing draft dates may remain unchanged.
          </Typography>}
          {requiresBackdateReason && <TextField
            label="Reason for late OT registration"
            value={details.backdateReason}
            onChange={event => updateDetails({ backdateReason: event.target.value })}
            required={dateChanged}
            multiline
            minRows={2}
            fullWidth
            helperText="Separate from the employee OT reason. Existing older drafts need this reason before submission."
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />}

          {/* Common overtime details */}

          {details.departmentId > 0 && (
            <CommonOvertimeDetails
              details={details}
              selectedEmployees={departmentEmployees.filter((employee) => selectedIds.includes(employee.id))}
              disabled={save.isPending}
              onChange={updateDetails}
            />
          )}

          {/* Invalid employees in existing drafts */}

          {employees.isSuccess &&
            invalidEmployeeIds.length > 0 && (
              <Alert
                severity="warning"
                action={
                  <Button
                    color="inherit"
                    size="small"
                    disabled={save.isPending}
                    onClick={
                      handleRemoveInvalidEmployees
                    }
                  >
                    Remove
                  </Button>
                }
              >
                {invalidEmployeeIds.length} selected
                employee(s) are no longer eligible
                for this department.
              </Alert>
            )}

          {/* Employee checkbox table */}

          {details.departmentId > 0 &&
            employees.isSuccess && (
              <EmployeeSelectionTable
                key={details.departmentId}
                employees={departmentEmployees}
                selectedIds={selectedIds}
                hours={details.hours}
                overrides={timeOverrides}
                onTimeChange={(employeeId, value) => {
                  setTimeOverrides(current => {
                    const next = { ...current };
                    if (value) next[employeeId] = value;
                    else delete next[employeeId];
                    return next;
                  });
                  setValidationError("");
                }}
                disabled={save.isPending}
                onToggle={handleToggleEmployee}
                onToggleAll={handleToggleAll}
              />
            )}

          {/* Overtime summary */}

          {selectedIds.length > 0 && (
            <OvertimeSummary
              employeeCount={selectedIds.length}
              hours={selectedIds.reduce((total, id) => {
                const time = timeOverrides[id];
                return total + (time ? calculateOvertimeHours(time.startTime, time.endTime) : details.hours);
              }, 0) / selectedIds.length}
            />
          )}

          {/* Form actions */}

          <Stack
            direction="row"
            spacing={2}
            sx={{ flexWrap: "wrap" }}
          >
            <Button
              component={Link}
              to={returnPath}
              disabled={save.isPending}
            >
              Cancel
            </Button>

            <Button
              type="button"
              variant="outlined"
              disabled={
                !selectedIds.length ||
                save.isPending
              }
              onClick={handleClearSelection}
            >
              Clear Selection
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={isSaveDisabled}
            >
              {save.isPending
                ? "Saving..."
                : `Save Draft (${selectedIds.length})`}
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </>
  );
}
