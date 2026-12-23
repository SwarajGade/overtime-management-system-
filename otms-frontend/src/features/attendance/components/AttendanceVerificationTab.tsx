import { useState } from "react";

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
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";

import {
  DataGrid,
  type GridColDef,
} from "@mui/x-data-grid";

import {
  useAttendanceImport,
  useAttendancePreview,
} from "../hooks/useEmployeeAttendance";

import type {
  AttendancePreview,
  AttendancePreviewRow,
} from "../types/attendanceTypes";

import {
  formatAttendanceDate,
  formatPunchTime,
} from "../utils/attendanceUtils";

// =========================================================
// COMPONENT PROPS
// =========================================================

interface AttendanceVerificationTabProps {
  canImport: boolean;
}

// =========================================================
// ATTENDANCE PREVIEW TABLE COLUMNS
// =========================================================

const columns: GridColDef<AttendancePreviewRow>[] = [
  {
    field: "reportRow",
    headerName: "Row",
    width: 75,
  },
  {
    field: "name",
    headerName: "Employee Name",
    flex: 1,
    minWidth: 180,
  },
  {
    field: "date",
    headerName: "Date",
    width: 145,
    valueFormatter: (value) =>
      formatAttendanceDate(value),
  },
  {
    field: "checkInTime",
    headerName: "Check In",
    width: 110,
    valueFormatter: (value) =>
      formatPunchTime(value),
  },
  {
    field: "checkOutTime",
    headerName: "Check Out",
    width: 110,
    valueFormatter: (value) =>
      formatPunchTime(value),
  },
  {
    field: "issue",
    headerName: "Verification Result",
    flex: 2,
    minWidth: 260,
    renderCell: ({ row }) =>
      row.issue ? (
        <Typography
          variant="body2"
          title={row.issue}
          sx={{
            color: "warning.main",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {row.issue}
        </Typography>
      ) : (
        <Chip
          label="Ready"
          size="small"
          color="success"
          variant="outlined"
        />
      ),
  },
];

// =========================================================
// ATTENDANCE VERIFICATION COMPONENT
// =========================================================

export default function AttendanceVerificationTab({
  canImport,
}: AttendanceVerificationTabProps) {

  // -------------------------------------------------------
  // Component state
  // -------------------------------------------------------

  const [file, setFile] = useState<File | null>(null);

  const [preview, setPreview] =
    useState<AttendancePreview | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);

  // -------------------------------------------------------
  // API mutations
  // -------------------------------------------------------

  const previewMutation = useAttendancePreview();
  const importMutation = useAttendanceImport();

  const busy =
    previewMutation.isPending ||
    importMutation.isPending;

  // -------------------------------------------------------
  // Preview uploaded attendance report
  // -------------------------------------------------------

  async function loadPreview(page = 0) {
    if (!file || !canImport || busy) {
      return;
    }

    try {
      const result = await previewMutation.mutateAsync({
        file,
        page,
      });

      setPreview(result);
    } catch {
      // Mutation error is displayed in the UI.
    }
  }

  // -------------------------------------------------------
  // Confirm attendance import
  // -------------------------------------------------------

  async function confirmImport() {
    if (!file || !canImport || busy) {
      return;
    }

    try {
      await importMutation.mutateAsync(file);

      setConfirmOpen(false);
      setPreview(null);
      setFile(null);
    } catch {
      setConfirmOpen(false);
    }
  }

  // -------------------------------------------------------
  // Permission validation
  // -------------------------------------------------------

  if (!canImport) {
    return (
      <Alert severity="info">
        You do not have permission to upload or confirm
        attendance reports.
      </Alert>
    );
  }

  // =======================================================
  // COMPONENT UI
  // =======================================================

  return (
    <Stack spacing={3}>

      {/* Attendance report upload section */}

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
          sx={{ mb: 1 }}
        >
          Import Attendance Report
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: "text.secondary",
            mb: 3,
          }}
        >
          Upload an attendance report and review employee
          matching and punch information before importing.
        </Typography>

        <Stack
          direction={{
            xs: "column",
            sm: "row",
          }}
          spacing={2}
          sx={{
            alignItems: {
              xs: "stretch",
              sm: "center",
            },
          }}
        >
          <Button
            component="label"
            variant="outlined"
            disabled={busy}
            startIcon={<UploadFileOutlinedIcon />}
          >
            Select Report

            <input
              hidden
              type="file"
              accept=".html,.htm,.xls"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);

                setPreview(null);

                previewMutation.reset();
                importMutation.reset();

                event.target.value = "";
              }}
            />
          </Button>

          <Typography
            variant="body2"
            sx={{
              overflowWrap: "anywhere",
            }}
          >
            {file?.name ?? "No file selected"}
          </Typography>

          <Button
            variant="contained"
            disabled={!file || busy}
            onClick={() => void loadPreview()}
          >
            {previewMutation.isPending
              ? "Processing..."
              : "Preview Report"}
          </Button>
        </Stack>
      </Paper>

      {/* Preview error message */}

      {previewMutation.isError && (
        <Alert severity="error">
          Unable to preview the attendance report.
        </Alert>
      )}

      {/* Import error message */}

      {importMutation.isError && (
        <Alert severity="error">
          Attendance import failed.
        </Alert>
      )}

      {/* Import success message */}

      {importMutation.data && (
        <Alert severity="success">
          Saved: {importMutation.data.saved}
          {" | "}
          Already recorded: {importMutation.data.alreadyRecorded}
          {" | "}
          Skipped: {importMutation.data.skipped}
        </Alert>
      )}

      {/* Attendance preview section */}

      {preview && (
        <>
          {/* Preview summary */}

          <Stack
            direction="row"
            spacing={2}
            useFlexGap
            sx={{
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <Chip
              label={`Total: ${preview.totalRows}`}
            />

            <Chip
              color="success"
              label={`Ready: ${preview.readyRows}`}
            />

            <Chip
              color="warning"
              label={`Review: ${preview.reviewRows}`}
            />
          </Stack>

          {/* Unmatched employee warning */}

          {preview.reviewRows > 0 && (
            <Alert severity="warning">
              Records requiring review will not be imported.
              Retain the original report so unmatched employees
              can be processed later.
            </Alert>
          )}

          {/* Attendance preview table */}

          <Paper
            variant="outlined"
            sx={{
              height: 520,
              width: "100%",
              borderRadius: 2,
            }}
          >
            <DataGrid
              rows={preview.rows}
              columns={columns}
              getRowId={(row) => row.reportRow}
              loading={previewMutation.isPending}
              rowCount={preview.totalRows}
              paginationMode="server"
              paginationModel={{
                page: preview.page,
                pageSize: preview.pageSize,
              }}
              onPaginationModelChange={(model) => {
                if (
                  model.page !== preview.page &&
                  !busy
                ) {
                  void loadPreview(model.page);
                }
              }}
              pageSizeOptions={[100]}
              disableRowSelectionOnClick
              disableColumnSorting
              disableColumnFilter
              disableColumnMenu
              sx={{
                border: 0,
              }}
            />
          </Paper>

          {/* Confirm attendance import button */}

          <Box
            sx={{
              display: "flex",
              justifyContent: "flex-end",
            }}
          >
            <Button
              variant="contained"
              color="success"
              disabled={
                preview.readyRows === 0 ||
                busy
              }
              startIcon={<CheckCircleOutlineIcon />}
              onClick={() => setConfirmOpen(true)}
            >
              Confirm Import
            </Button>
          </Box>
        </>
      )}

      {/* Attendance import confirmation dialog */}

      <Dialog
        open={confirmOpen}
        maxWidth="xs"
        fullWidth
        onClose={() => {
          if (!busy) {
            setConfirmOpen(false);
          }
        }}
      >
        <DialogTitle>
          Confirm Attendance Import
        </DialogTitle>

        <DialogContent>
          <Typography variant="body2">
            Import the validated attendance records?
            Existing records will not be overwritten.
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button
            disabled={busy}
            onClick={() => setConfirmOpen(false)}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="success"
            disabled={busy}
            onClick={() => void confirmImport()}
          >
            {importMutation.isPending ? (
              <CircularProgress
                size={20}
                color="inherit"
              />
            ) : (
              "Confirm"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}