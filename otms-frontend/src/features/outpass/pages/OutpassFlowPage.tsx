
import { useState, type FormEvent } from "react";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";

import { useAccess } from "../../auth/hooks/useAccess";
import { useActiveOutpassTypes } from "../hooks/useOutPassTypes";

import {
  flowApi,
  type OutpassRequest,
  type OutpassEmployee,
} from "../flowApi";

import { getErrorMessage } from "../../../utils/errorUtils";

import OutpassPrintDialog from "../components/OutpassPrintDialog";
import OutpassGateScanner from "../components/OutpassGateScanner";
import OutpassEmployeeAutocomplete from "../../outpass/components/OutpassEmployeeAutocomplete";

type Mode =
  | "create"
  | "requests"
  | "approvals"
  | "verification"
  | "gate"
  | "outside"
  | "reports";

type OutpassAction =
  | "approve"
  | "reject"
  | "verify"
  | "verify-reject"
  | "out"
  | "in"
  | "cancel";

const PAGE_SIZE = 50;

const LABELS: Record<Mode, string> = {
  create: "Create Outpass",
  requests: "Outpass Requests",
  approvals: "Outpass Approvals",
  verification: "Checking Centre",
  gate: "Gate Entry / Exit",
  outside: "Currently Outside",
  reports: "Outpass Reports",
};

const STATUSES = [
  "",
  "PENDING_APPROVAL",
  "APPROVED",
  "VERIFIED",
  "EXITED",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

const PRINTABLE_STATUSES = new Set([
  "APPROVED",
  "VERIFIED",
  "EXITED",
]);

const CANCELLABLE_STATUSES = new Set([
  "PENDING_APPROVAL",
  "APPROVED",
  "VERIFIED",
]);

const CHECKPOINT_ACTIONS = new Set<OutpassAction>([
  "verify",
  "verify-reject",
  "out",
  "in",
]);

const REJECTION_ACTIONS = new Set<OutpassAction>([
  "reject",
  "verify-reject",
]);

function formatTime(value: string | null): string {
  return value
    ? new Date(value).toLocaleString()
    : "—";
}

function formatMinutes(value: number | null): string {
  return value == null ? "—" : `${value} min`;
}

function dateInput(date: Date): string {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1,
  ).padStart(2, "0");

  const day = String(
    date.getDate(),
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getStartDate(): string {
  const date = new Date();

  date.setDate(date.getDate() - 14);

  return dateInput(date);
}

function getStatusColor(status: string) {
  switch (status) {
    case "APPROVED":
    case "VERIFIED":
    case "COMPLETED":
      return "success" as const;

    case "PENDING_APPROVAL":
      return "warning" as const;

    case "EXITED":
      return "info" as const;

    case "REJECTED":
    case "CANCELLED":
      return "error" as const;

    default:
      return "default" as const;
  }
}

function downloadReport(blob: Blob): void {
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "outpass-report.xlsx";

  document.body.appendChild(link);

  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function OutpassFlowContent({
  mode,
}: {
  mode: Mode;
}) {
  const client = useQueryClient();

  const access = useAccess();

  const permissions =
    access.data?.permissions ?? [];

  const has = (code: string) =>
    permissions.includes(code);

  const isCreate = mode === "create";
  const isReports = mode === "reports";

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);

  const [fromDate, setFromDate] =
    useState(getStartDate);

  const [toDate, setToDate] = useState(
    () => dateInput(new Date()),
  );

  const [employeeCode, setEmployeeCode] =
    useState("");

  const [selectedEmployee, setSelectedEmployee] =
    useState<OutpassEmployee | null>(null);

  const [typeId, setTypeId] = useState("");
  const [minutes, setMinutes] = useState("");
  const [reason, setReason] = useState("");

  const [selected, setSelected] =
    useState<OutpassRequest | null>(null);

  const [printData, setPrintData] =
    useState<OutpassRequest | null>(null);
  const [qrUrl, setQrUrl] = useState("");

  const [checkpointId, setCheckpointId] =
    useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const types = useActiveOutpassTypes(isCreate);

  const checkpoints = useQuery({
    queryKey: ["outpass", "checkpoints"],
    queryFn: flowApi.checkpoints,

    enabled:
      !isCreate &&
      (
        has("OUTPASS_VERIFY") ||
        has("OUTPASS_GATE")
      ),
  });

  const forcedStatus =
    mode === "approvals"
      ? "PENDING_APPROVAL"
      : mode === "verification"
        ? "APPROVED"
        : mode === "outside"
          ? "EXITED"
          : status || undefined;

  const requests = useQuery({
    queryKey: [
      "outpass",
      "requests",
      forcedStatus,
      page,
      isReports ? fromDate : "",
      isReports ? toDate : "",
      isReports ? employeeCode : "",
    ],

    queryFn: () =>
      isReports ? flowApi.report(page, fromDate, toDate, employeeCode) : flowApi.requests(
        forcedStatus,
        page,
        isReports ? fromDate : undefined,
        isReports ? toDate : undefined,
        isReports ? employeeCode : undefined,
      ),

    enabled: !isCreate && (!isReports || has("OUTPASS_REPORT_VIEW")),
  });

  function refreshOutpasses() {
    return client.invalidateQueries({
      queryKey: ["outpass"],
    });
  }

  function resetForm() {
    setSelectedEmployee(null);
    setTypeId("");
    setMinutes("");
    setReason("");
    setError("");
  }

  const issue = useMutation({
    mutationFn: flowApi.issue,

    onSuccess: pass => {
      resetForm();

      setMessage(
        `Outpass ${pass.passNumber} issued successfully`,
      );

      if (PRINTABLE_STATUSES.has(pass.status)) {
        setSelected(null);
        setPrintData(pass);
      } else {
        setSelected(pass);
      }

      void refreshOutpasses();
    },
  });

  const action = useMutation({
    mutationFn: ({
      id,
      name,
      remarks,
      checkpoint,
    }: {
      id: number;
      name: OutpassAction;
      remarks: string;
      checkpoint?: number;
    }) =>
      flowApi.act(
        id,
        name,
        remarks,
        checkpoint,
      ),

    onSuccess: async pass => {
      await refreshOutpasses();

      setSelected(pass);
      setMessage("Outpass updated successfully");
    },
  });

  const exportReport = useMutation({
    mutationFn: () =>
      flowApi.export(
        fromDate,
        toDate,
        employeeCode,
      ),

    onSuccess: downloadReport,
  });

  function handlePassTypeChange(value: string) {
    setTypeId(value);

    const type = types.data?.find(
      item => item.id === Number(value),
    );

    setMinutes(
      type?.defaultDurationMinutes?.toString() ??
      "",
    );
  }

  async function handleIssue(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!selectedEmployee || !typeId) {
      setError("Select an employee and pass type.");
      return;
    }

    const allowedMinutes =
      minutes.trim() === ""
        ? null
        : Number(minutes);

    if (
      allowedMinutes !== null &&
      (
        !Number.isInteger(allowedMinutes) ||
        allowedMinutes <= 0
      )
    ) {
      setError(
        "Allowed minutes must be a positive whole number.",
      );

      return;
    }

    try {
      await issue.mutateAsync({
        employeeId: selectedEmployee.id,
        passTypeId: Number(typeId),
        allowedMinutes,
        reason: reason.trim(),
      });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function open(pass: OutpassRequest) {
    setError("");
    setCheckpointId("");

    try {
      setSelected(
        await flowApi.request(pass.id),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function lookup() {
    const passNumber = search.trim();

    if (!passNumber) {
      return;
    }

    setError("");
    setCheckpointId("");

    try {
      setSelected(
        await flowApi.lookup(passNumber),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function act(name: OutpassAction) {
    if (!selected) {
      return;
    }

    if (
      CHECKPOINT_ACTIONS.has(name) &&
      !checkpointId
    ) {
      setError(
        "Select the checking centre or gate first.",
      );

      return;
    }

    const confirmed = window.confirm(
      `Confirm ${name.toUpperCase()} for ${selected.passNumber}?`,
    );

    if (!confirmed) {
      return;
    }

    const remarks = REJECTION_ACTIONS.has(name)
      ? window.prompt("Reason for rejection (required)")
      : "";

    if (
      remarks === null ||
      (
        REJECTION_ACTIONS.has(name) &&
        !remarks.trim()
      )
    ) {
      return;
    }

    setError("");

    try {
      await action.mutateAsync({
        id: selected.id,
        name,
        remarks: remarks.trim(),

        checkpoint: checkpointId
          ? Number(checkpointId)
          : undefined,
      });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function printPass() {
    if (!selected) {
      return;
    }

    setPrintData(selected);
    setSelected(null);
  }

  async function showQr(pass: OutpassRequest) {
    setError("");
    try {
      const image = await flowApi.qr(pass.id);
      setQrUrl(URL.createObjectURL(image));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function closeQr() {
    URL.revokeObjectURL(qrUrl);
    setQrUrl("");
  }

  async function reprint(pass: OutpassRequest) {
    setError("");
    try {
      setPrintData(await flowApi.request(pass.id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function resetReportDates() {
    setFromDate(getStartDate());
    setToDate(dateInput(new Date()));
    setPage(0);
  }

  async function handleExport() {
    setError("");

    if (!fromDate || !toDate || fromDate > toDate) {
      setError("Select a valid date range.");
      return;
    }

    try {
      await exportReport.mutateAsync();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const rows = requests.data ?? [];

  const availableCheckpoints = (
    checkpoints.data ?? []
  ).filter(cp => {
    if (!cp.active || !selected) {
      return false;
    }

    if (mode === "verification") {
      return cp.checkpointType === "CHECKING_CENTRE";
    }

    if (selected.movementType === "INTERNAL") {
      return [
        "INTERNAL_GATE",
        "ENTRY_EXIT_GATE",
      ].includes(cp.checkpointType);
    }

    if (selected.status === "EXITED") {
      return [
        "ENTRY_GATE",
        "ENTRY_EXIT_GATE",
      ].includes(cp.checkpointType);
    }

    return [
      "EXIT_GATE",
      "ENTRY_EXIT_GATE",
    ].includes(cp.checkpointType);
  });

  return (
    <Stack
      spacing={3}
      sx={{
        width: "100%",
        minWidth: 0,
      }}
    >
      {/* Page heading */}

      <Box>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            fontSize: {
              xs: "1.5rem",
              md: "1.85rem",
            },
          }}
        >
          {LABELS[mode]}
        </Typography>

        {isCreate && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.75 }}
          >
            Issue and manage employee movement passes.
          </Typography>
        )}
      </Box>

      {message && (
        <Alert
          severity="success"
          onClose={() => setMessage("")}
        >
          {message}
        </Alert>
      )}

      {error && (
        <Alert
          severity="error"
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      {isCreate ? (
        <Box
          sx={{
            width: "100%",
            maxWidth: 1200,
            mx: "auto",
          }}
        >
          <Stack spacing={2.5}>
            <Paper
              variant="outlined"
              sx={{
                borderRadius: 3,
                overflow: "hidden",
              }}
            >
              <Box
                component="form"
                onSubmit={handleIssue}
              >
                <Stack
                  spacing={3}
                  sx={{
                    p: {
                      xs: 2,
                      sm: 3,
                      lg: 4,
                    },
                  }}
                >
                  {/* Employee information */}

                  <Stack
                    direction="row"
                    spacing={2}
                    sx={{
                      alignItems: "center",
                    }}
                  >
                    <Box
                      sx={{
                        p: 1.5,
                        display: "flex",
                        borderRadius: 2,
                        bgcolor: "action.hover",
                        color: "primary.main",
                      }}
                    >
                      <PersonOutlineIcon />
                    </Box>

                    <Box>
                      <Typography
                        variant="h6"
                        sx={{ fontWeight: 600 }}
                      >
                        Employee Information
                      </Typography>

                      <Typography
                        variant="body2"
                        color="text.secondary"
                      >
                        Select the employee requesting an outpass.
                      </Typography>
                    </Box>
                  </Stack>

                  <OutpassEmployeeAutocomplete
                    value={selectedEmployee}
                    onChange={setSelectedEmployee}
                    disabled={issue.isPending}
                  />

                  {selectedEmployee && (
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "1fr",
                          sm: "repeat(3, minmax(0, 1fr))",
                        },
                        gap: 2,
                        p: 2,
                        bgcolor: "action.hover",
                        borderRadius: 2,
                      }}
                    >
                      <Box>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Employee Code
                        </Typography>

                        <Typography
                          variant="body2"
                          sx={{ fontWeight: 600 }}
                        >
                          {selectedEmployee.employeeCode}
                        </Typography>
                      </Box>

                      <Box>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Employee Name
                        </Typography>

                        <Typography
                          variant="body2"
                          sx={{ fontWeight: 600 }}
                        >
                          {selectedEmployee.fullName}
                        </Typography>
                      </Box>

                      <Box>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Department
                        </Typography>

                        <Typography
                          variant="body2"
                          sx={{ fontWeight: 600 }}
                        >
                          {selectedEmployee.departmentName}
                        </Typography>
                      </Box>
                    </Box>
                  )}

                  <Divider />

                  {/* Outpass information */}

                  <Stack
                    direction="row"
                    spacing={2}
                    sx={{
                      alignItems: "center",
                    }}
                  >
                    <Box
                      sx={{
                        p: 1.5,
                        display: "flex",
                        borderRadius: 2,
                        bgcolor: "action.hover",
                        color: "primary.main",
                      }}
                    >
                      <AssignmentOutlinedIcon />
                    </Box>

                    <Box>
                      <Typography
                        variant="h6"
                        sx={{ fontWeight: 600 }}
                      >
                        Outpass Details
                      </Typography>

                      <Typography
                        variant="body2"
                        color="text.secondary"
                      >
                        Specify the pass type, duration and purpose.
                      </Typography>
                    </Box>
                  </Stack>

                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr",
                        md: "repeat(2, minmax(0, 1fr))",
                      },
                      gap: 3,
                    }}
                  >
                    <TextField
                      select
                      fullWidth
                      required
                      label="Pass type"
                      value={typeId}
                      disabled={
                        issue.isPending ||
                        types.isLoading
                      }
                      onChange={event =>
                        handlePassTypeChange(
                          event.target.value,
                        )
                      }
                      helperText="Select the required pass category"
                    >
                      {(types.data ?? []).map(type => (
                        <MenuItem
                          key={type.id}
                          value={type.id}
                        >
                          {type.name}
                        </MenuItem>
                      ))}
                    </TextField>

                    <TextField
                      fullWidth
                      label="Allowed minutes"
                      type="number"
                      value={minutes}
                      disabled={issue.isPending}
                      onChange={event =>
                        setMinutes(event.target.value)
                      }
                      slotProps={{
                        htmlInput: {
                          min: 1,
                          step: 1,
                        },
                      }}
                      helperText="Leave blank if no fixed duration"
                    />
                  </Box>

                  {types.isError && (
                    <Alert severity="error">
                      {getErrorMessage(types.error)}
                    </Alert>
                  )}

                  <TextField
                    fullWidth
                    label="Purpose / reason"
                    placeholder="Enter the purpose of this outpass..."
                    multiline
                    minRows={3}
                    value={reason}
                    disabled={issue.isPending}
                    onChange={event =>
                      setReason(event.target.value)
                    }
                  />
                </Stack>

                <Divider />

                {/* Form actions */}

                <Stack
                  direction={{
                    xs: "column-reverse",
                    sm: "row",
                  }}
                  spacing={2}
                  sx={{
                    p: {
                      xs: 2,
                      sm: 3,
                    },
                    bgcolor: "action.hover",
                    justifyContent: "flex-end",
                  }}
                >
                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={
                      <RestartAltOutlinedIcon />
                    }
                    disabled={issue.isPending}
                    onClick={resetForm}
                    sx={{
                      minWidth: 120,
                      py: 1.2,
                      textTransform: "none",
                    }}
                  >
                    Reset
                  </Button>

                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={
                      <ConfirmationNumberOutlinedIcon />
                    }
                    disabled={
                      issue.isPending ||
                      !selectedEmployee ||
                      !typeId
                    }
                    sx={{
                      minWidth: 180,
                      py: 1.2,
                      textTransform: "none",
                    }}
                  >
                    {issue.isPending
                      ? "Issuing Outpass..."
                      : "Issue Outpass"}
                  </Button>
                </Stack>
              </Box>
            </Paper>

          </Stack>
        </Box>
      ) : (
        <>
          {/* Search and filters */}

          <Paper
            variant="outlined"
            sx={{
              p: 2.5,
              borderRadius: 2,
            }}
          >
            <Stack spacing={2}>
              <Stack
                direction={{
                  xs: "column",
                  sm: "row",
                }}
                spacing={2}
              >
                <TextField
                  fullWidth
                  size="small"
                  label="Scan or enter pass number"
                  value={search}
                  onChange={event =>
                    setSearch(event.target.value)
                  }
                  onKeyDown={event => {
                    if (event.key === "Enter") {
                      void lookup();
                    }
                  }}
                />

                <Button
                  variant="contained"
                  onClick={() => void lookup()}
                  disabled={!search.trim()}
                  sx={{
                    minWidth: 110,
                    textTransform: "none",
                  }}
                >
                  Look up
                </Button>

                {(mode === "requests" ||
                  isReports) && (
                    <TextField
                      select
                      size="small"
                      label="Status"
                      value={status}
                      onChange={event => {
                        setStatus(event.target.value);
                        setPage(0);
                      }}
                      sx={{ minWidth: 200 }}
                    >
                      {STATUSES.map(item => (
                        <MenuItem
                          key={item}
                          value={item}
                        >
                          {item
                            ? item.replaceAll("_", " ")
                            : "All"}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
              </Stack>

              {isReports && (
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: "repeat(2, minmax(0, 1fr))",
                      lg: "repeat(3, minmax(0, 1fr)) auto auto",
                    },
                    gap: 2,
                  }}
                >
                  <TextField
                    label="OUT date from"
                    type="date"
                    size="small"
                    value={fromDate}
                    onChange={event => {
                      setFromDate(event.target.value);
                      setPage(0);
                    }}
                    slotProps={{
                      inputLabel: { shrink: true },
                    }}
                  />

                  <TextField
                    label="OUT date to"
                    type="date"
                    size="small"
                    value={toDate}
                    onChange={event => {
                      setToDate(event.target.value);
                      setPage(0);
                    }}
                    slotProps={{
                      inputLabel: { shrink: true },
                    }}
                  />

                  <TextField
                    label="Employee code"
                    size="small"
                    value={employeeCode}
                    onChange={event => {
                      setEmployeeCode(
                        event.target.value,
                      );
                      setPage(0);
                    }}
                  />

                  <Button
                    variant="outlined"
                    onClick={resetReportDates}
                    sx={{ textTransform: "none" }}
                  >
                    Last 15 days
                  </Button>

                  {has("OUTPASS_REPORT_EXPORT") && <Button
                    variant="contained"
                    color="success"
                    disabled={
                      exportReport.isPending ||
                      !fromDate ||
                      !toDate
                    }
                    onClick={() => void handleExport()}
                    sx={{ textTransform: "none" }}
                  >
                    {exportReport.isPending
                      ? "Exporting..."
                      : "Export Excel"}
                  </Button>}
                </Box>
              )}
            </Stack>
          </Paper>

          {requests.isError && (
            <Alert severity="error">
              {getErrorMessage(requests.error)}
            </Alert>
          )}

          {/* Requests table */}

          <Paper
            variant="outlined"
            sx={{
              overflow: "hidden",
              borderRadius: 2,
            }}
          >
            <Box sx={{ overflowX: "auto" }}>
              <Box
                component="table"
                sx={{
                  width: "100%",
                  borderCollapse: "collapse",

                  "th, td": {
                    px: 2,
                    py: 1.5,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                    textAlign: "left",
                    whiteSpace: "nowrap",
                    fontSize: "0.875rem",
                  },

                  th: {
                    bgcolor: "action.hover",
                    fontWeight: 600,
                  },

                  "tbody tr:hover": {
                    bgcolor: "action.hover",
                  },
                }}
              >
                <thead>
                  <tr>
                    <th>Pass</th>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>OUT</th>
                    <th>IN</th>
                    <th>Overdue</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map(pass => (
                    <tr key={pass.id}>
                      <td>{pass.passNumber}</td>

                      <td>
                        <Typography
                          variant="body2"
                          sx={{ fontWeight: 500 }}
                        >
                          {pass.employeeName}
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          {pass.employeeCode}
                        </Typography>
                      </td>

                      <td>{pass.departmentName}</td>
                      <td>{pass.passTypeName}</td>

                      <td>
                        <Chip
                          size="small"
                          variant="outlined"
                          color={getStatusColor(pass.status)}
                          label={pass.status.replaceAll("_", " ")}
                        />
                      </td>

                      <td>{formatTime(pass.outAt)}</td>
                      <td>{formatTime(pass.inAt)}</td>

                      <td>
                        {formatMinutes(pass.overdueMinutes)}
                      </td>

                      <td>
                        <Stack direction="row" spacing={1}>
                          <Button size="small" onClick={() => void open(pass)}>View Pass</Button>
                          {has("OUTPASS_REQUEST_VIEW") && PRINTABLE_STATUSES.has(pass.status) && <>
                            <Button size="small" onClick={() => void showQr(pass)}>View QR Code</Button>
                            <Button size="small" onClick={() => void reprint(pass)}>Reprint Pass</Button>
                          </>}
                        </Stack>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Box>
            </Box>

            {requests.isLoading && (
              <Typography
                color="text.secondary"
                sx={{ p: 4, textAlign: "center" }}
              >
                Loading outpasses...
              </Typography>
            )}

            {!requests.isLoading &&
              !requests.isError &&
              rows.length === 0 && (
                <Typography
                  color="text.secondary"
                  sx={{ p: 4, textAlign: "center" }}
                >
                  {isReports && !has("OUTPASS_REPORT_VIEW")
                    ? "You can export the report for the selected dates."
                    : "No outpasses found."}
                </Typography>
              )}

            <Stack
              direction="row"
              spacing={2}
              sx={{
                p: 2,
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Typography
                variant="body2"
                color="text.secondary"
              >
                Page {page + 1}
              </Typography>

              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  disabled={
                    page === 0 ||
                    requests.isFetching
                  }
                  onClick={() =>
                    setPage(current => current - 1)
                  }
                >
                  Previous
                </Button>

                <Button
                  variant="outlined"
                  disabled={
                    rows.length < PAGE_SIZE ||
                    requests.isFetching
                  }
                  onClick={() =>
                    setPage(current => current + 1)
                  }
                >
                  Next
                </Button>
              </Stack>
            </Stack>
          </Paper>
        </>
      )}

      {/* Outpass details dialog */}

      <Dialog
        open={selected !== null}
        fullWidth
        maxWidth="md"
        onClose={() => setSelected(null)}
      >
        <DialogTitle>
          <Stack
            direction="row"
            spacing={2}
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
            }}
          >
            <Typography
              variant="h6"
              sx={{ fontWeight: 600 }}
            >
              Outpass {selected?.passNumber}
            </Typography>

            {selected && (
              <Chip
                size="small"
                color={getStatusColor(selected.status)}
                label={selected.status.replaceAll("_", " ")}
              />
            )}
          </Stack>
        </DialogTitle>

        {selected && (
          <DialogContent dividers>
            <Stack spacing={3}>
              {error && (
                <Alert severity="error">
                  {error}
                </Alert>
              )}

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "repeat(2, minmax(0, 1fr))",
                  },
                  gap: 2.5,
                }}
              >
                {[
                  {
                    label: "Employee",
                    value: `${selected.employeeCode} — ${selected.employeeName}`,
                  },
                  {
                    label: "Department",
                    value: selected.departmentName,
                  },
                  {
                    label: "Pass Type",
                    value: selected.passTypeName,
                  },
                  {
                    label: "Movement Type",
                    value: selected.movementType,
                  },
                  {
                    label: "Allowed Duration",
                    value: formatMinutes(selected.allowedMinutes),
                  },
                  {
                    label: "Issued At",
                    value: formatTime(selected.issuedAt),
                  },
                  {
                    label: "OUT Time",
                    value: formatTime(selected.outAt),
                  },
                  {
                    label: "Expected Return",
                    value: formatTime(selected.expectedReturnAt),
                  },
                  {
                    label: "IN Time",
                    value: formatTime(selected.inAt),
                  },
                  {
                    label: "Actual Duration",
                    value: formatMinutes(selected.actualMinutes),
                  },
                  {
                    label: "Overdue",
                    value: formatMinutes(selected.overdueMinutes),
                  },
                  {
                    label: "Reason",
                    value: selected.reason || "—",
                  },
                ].map(item => (
                  <Box key={item.label}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      {item.label}
                    </Typography>

                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 500,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {item.value}
                    </Typography>
                  </Box>
                ))}
              </Box>

              <Divider />

              <Typography
                variant="h6"
                sx={{ fontWeight: 600 }}
              >
                Movement History
              </Typography>

              <Stack spacing={1.5}>
                {(selected.events ?? []).map((event, index) => (
                  <Box
                    key={`${event.eventAt}-${index}`}
                    sx={{
                      pl: 2,
                      py: 0.5,
                      borderLeft: "3px solid",
                      borderColor: "primary.main",
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600 }}
                    >
                      {event.eventType.replaceAll("_", " ")}
                    </Typography>

                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      {formatTime(event.eventAt)}
                      {" · "}
                      {event.actorName}

                      {event.checkpointName
                        ? ` · ${event.checkpointName}`
                        : ""}
                    </Typography>

                    {event.remarks && (
                      <Typography variant="body2">
                        {event.remarks}
                      </Typography>
                    )}
                  </Box>
                ))}

                {!selected.events?.length && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    No movement history available.
                  </Typography>
                )}
              </Stack>

              {(has("OUTPASS_VERIFY") ||
                has("OUTPASS_GATE")) && (
                  <TextField
                    select
                    fullWidth
                    label="Checking centre / gate"
                    value={checkpointId}
                    onChange={event =>
                      setCheckpointId(event.target.value)
                    }
                  >
                    {availableCheckpoints.map(cp => (
                      <MenuItem
                        key={cp.id}
                        value={cp.id}
                      >
                        {cp.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
            </Stack>
          </DialogContent>
        )}

        <DialogActions
          sx={{
            p: 2,
            flexWrap: "wrap",
            gap: 1,
          }}
        >
          {selected &&
            has("OUTPASS_REQUEST_VIEW") &&
            PRINTABLE_STATUSES.has(selected.status) && (
              <Button
                variant="outlined"
                onClick={printPass}
              >
                Print Pass
              </Button>
            )}

          {selected?.status === "PENDING_APPROVAL" &&
            has("OUTPASS_APPROVE") && (
              <>
                <Button
                  color="success"
                  disabled={action.isPending}
                  onClick={() => void act("approve")}
                >
                  Approve
                </Button>

                <Button
                  color="error"
                  disabled={action.isPending}
                  onClick={() => void act("reject")}
                >
                  Reject
                </Button>
              </>
            )}

          {selected?.status === "APPROVED" &&
            selected.verificationRequired &&
            has("OUTPASS_VERIFY") && (
              <>
                <Button
                  color="success"
                  disabled={action.isPending}
                  onClick={() => void act("verify")}
                >
                  Security check complete
                </Button>

                <Button
                  color="error"
                  disabled={action.isPending}
                  onClick={() => void act("verify-reject")}
                >
                  Reject check
                </Button>
              </>
            )}

          {selected &&
            (
              selected.status === "VERIFIED" ||
              (
                selected.status === "APPROVED" &&
                !selected.verificationRequired
              )
            ) &&
            has("OUTPASS_GATE") && (
              <Button
                disabled={action.isPending}
                onClick={() => void act("out")}
              >
                Record OUT
              </Button>
            )}

          {selected?.status === "EXITED" &&
            has("OUTPASS_GATE") && (
              <Button
                disabled={action.isPending}
                onClick={() => void act("in")}
              >
                Record IN
              </Button>
            )}

          {selected &&
            CANCELLABLE_STATUSES.has(selected.status) &&
            has("OUTPASS_REQUEST_CANCEL") && (
              <Button
                color="error"
                disabled={action.isPending}
                onClick={() => void act("cancel")}
              >
                Cancel pass
              </Button>
            )}

          <Button
            variant="outlined"
            onClick={() => setSelected(null)}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <OutpassPrintDialog
        key={printData?.id ?? "closed"}
        open={printData !== null}
        data={printData}
        onClose={() => setPrintData(null)}
      />
      <Dialog open={!!qrUrl} onClose={closeQr}>
        <DialogTitle>Outpass QR Code</DialogTitle>
        <DialogContent>{qrUrl && <Box component="img" src={qrUrl} alt="Outpass QR code" sx={{ width: 280, height: 280 }} />}</DialogContent>
        <DialogActions><Button onClick={closeQr}>Close</Button></DialogActions>
      </Dialog>
    </Stack>
  );
}

export default function OutpassFlowPage({
  mode,
}: {
  mode: Mode;
}) {
  if (mode === "gate") {
    return <OutpassGateScanner />;
  }

  return (
    <OutpassFlowContent
      key={mode}
      mode={mode}
    />
  );
}
