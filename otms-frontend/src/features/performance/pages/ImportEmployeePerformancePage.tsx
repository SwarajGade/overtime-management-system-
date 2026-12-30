import { useState } from "react";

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
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

import { Link } from "react-router-dom";

import { getErrorMessage } from "../../../utils/errorUtils";

import {
  employeePerformanceImportApi,
  type PerformanceImportPreview,
} from "../api/employeePerformanceImportApi";

const cellSx = {
  whiteSpace: "nowrap",
  px: 1.25,
  py: 0.85,
  fontSize: "0.78rem",
};

const headerCellSx = {
  ...cellSx,
  fontWeight: 700,
  bgcolor: "background.default",
};

export default function ImportEmployeePerformancePage() {
  const queryClient = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] =
    useState<PerformanceImportPreview | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const history = useQuery({
    queryKey: ["performance", "employee-import-history"],
    queryFn: ({ signal }) =>
      employeePerformanceImportApi.history(signal),
  });

  const template = useMutation({
    mutationFn: employeePerformanceImportApi.template,
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "employee-performance-template.xlsx";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    onError: (reason) => setError(getErrorMessage(reason)),
  });

  const previewMutation = useMutation({
    mutationFn: employeePerformanceImportApi.preview,
    onSuccess: setPreview,
    onError: (reason) => setError(getErrorMessage(reason)),
  });

  const confirmMutation = useMutation({
    mutationFn: ({ workbook, hash }: { workbook: File; hash: string }) =>
      employeePerformanceImportApi.confirm(workbook, hash),
    onSuccess: async (result) => {
      setSuccess(
        result.alreadyImported
          ? "This workbook was imported already; no rows were added again."
          : `Imported ${result.rowCount} employee performance rows.`,
      );
      setFile(null);
      setPreview(null);
      await queryClient.invalidateQueries({
        queryKey: ["performance", "employee-import-history"],
      });
    },
    onError: (reason) => setError(getErrorMessage(reason)),
  });

  const busy =
    template.isPending ||
    previewMutation.isPending ||
    confirmMutation.isPending;

  function chooseFile(next: File | null) {
    setFile(null);
    setPreview(null);
    setError("");
    setSuccess("");

    if (!next) return;

    if (
      !next.name.toLowerCase().endsWith(".xlsx") ||
      next.size === 0 ||
      next.size > 10 * 1024 * 1024
    ) {
      setError("Select a nonempty .xlsx workbook up to 10 MB.");
      return;
    }

    setFile(next);
  }

  // const canConfirm =
  //   !!file &&
  //   !!preview &&
  //   !busy &&
  //   preview.rowCount > 0 &&
  //   (preview.issues.length === 0 || preview.alreadyImported);

  const canConfirm =
    !!file &&
    !!preview &&
    !busy &&
    (preview.alreadyImported || preview.rowCount > 0);

  return (
    <Stack spacing={2} sx={{ width: "100%", mx: "auto" }}>
      {/* Compact page header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Button
            component={Link}
            to="/performance"
            size="small"
            startIcon={<ArrowBackOutlinedIcon />}
            sx={{ mb: 0.5, px: 0 }}
          >
            Performance Reports
          </Button>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Import Employee Performance
          </Typography>
        </Box>
        <Chip
          size="small"
          variant="outlined"
          label="Excel workbook · .xlsx · Max 10 MB"
        />
      </Stack>

      {error && (
        <Alert severity="error" onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert
          severity="success"
          onClose={() => setSuccess("")}
          icon={<CheckCircleOutlineOutlinedIcon />}
        >
          {success}
        </Alert>
      )}

      {/* Upload toolbar */}
      <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.5}
          sx={{
            alignItems: { xs: "stretch", md: "center" },
            justifyContent: "space-between",
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: "wrap" }}
          >
            <Button
              size="small"
              variant="outlined"
              startIcon={<DownloadOutlinedIcon />}
              disabled={busy}
              onClick={() => {
                setError("");
                template.mutate();
              }}
            >
              {template.isPending ? "Downloading…" : "Download Template"}
            </Button>

            <Button
              size="small"
              component="label"
              variant="outlined"
              startIcon={<CloudUploadOutlinedIcon />}
              disabled={busy}
            >
              Choose Excel File
              <input
                type="file"
                accept=".xlsx"
                hidden
                disabled={busy}
                onChange={(event) => {
                  chooseFile(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }}
              />
            </Button>

            <Button
              size="small"
              variant="contained"
              startIcon={<VisibilityOutlinedIcon />}
              disabled={!file || busy}
              onClick={() => {
                if (!file) return;
                setError("");
                setSuccess("");
                setPreview(null);
                previewMutation.mutate(file);
              }}
            >
              {previewMutation.isPending ? "Reading…" : "Preview Workbook"}
            </Button>

            {file && (
              <Button
                size="small"
                color="inherit"
                startIcon={<CloseOutlinedIcon />}
                disabled={busy}
                onClick={() => chooseFile(null)}
              >
                Clear
              </Button>
            )}
          </Stack>

          {file ? (
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", minWidth: 0 }}
            >
              <InsertDriveFileOutlinedIcon color="action" fontSize="small" />
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 600 }}
                  noWrap
                  title={file.name}
                >
                  {file.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </Typography>
              </Box>
            </Stack>
          ) : (
            <Typography variant="caption" color="text.secondary">
              Select a workbook to validate its rows before importing.
            </Typography>
          )}
        </Stack>
        {(template.isPending || previewMutation.isPending || confirmMutation.isPending) && (
          <Box sx={{ pt: 1.5 }}>
            <Divider sx={{ mb: 1.25 }} />
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <CircularProgress size={15} />
              <Typography variant="caption" color="text.secondary">
                {template.isPending
                  ? "Preparing template…"
                  : previewMutation.isPending
                    ? "Reading and validating workbook…"
                    : "Importing performance records…"}
              </Typography>
            </Stack>
          </Box>
        )}
      </Paper>

      {/* Preview results */}
      {preview && (
        <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
          <Stack spacing={1.5}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              sx={{
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
              }}
            >
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Workbook Preview
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {preview.rowCount} records found
                  {preview.rows.length < preview.rowCount
                    ? ` · displaying first ${preview.rows.length}`
                    : " · all preview rows displayed"}
                </Typography>
              </Box>
              <Button
                size="small"
                variant="contained"
                disabled={!canConfirm}
                startIcon={<CheckCircleOutlineOutlinedIcon />}
                onClick={() => {
                  if (!file) return;
                  setError("");
                  confirmMutation.mutate({
                    workbook: file,
                    hash: preview.fileHash,
                  });
                }}
              >
                {confirmMutation.isPending
                  ? "Importing…"
                  : preview.alreadyImported
                    ? "Show Existing Import"
                    : "Confirm Import"}
              </Button>
            </Stack>

            {preview.alreadyImported && (
              <Alert severity="info" sx={{ py: 0 }}>
                This exact workbook was imported already. Confirming will not add duplicate rows.
              </Alert>
            )}

            {/* {preview.issues.length > 0 && (
              <Alert severity="error" sx={{ py: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {preview.issues.length} validation issue(s) found. Resolve them in Excel and preview again.
                </Typography>
                {preview.issues.map((issue, index) => (
                  <Typography key={`${index}-${issue}`} variant="body2">
                    • {issue}
                  </Typography>
                ))}
              </Alert>
            )} */}
            {preview.issues.length > 0 && (
              <Alert severity="warning" sx={{ py: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {preview.issues.length} validation issue(s) found.
                  Invalid rows will be skipped; valid rows can still be imported.
                </Typography>

                {preview.issues.map((issue, index) => (
                  <Typography key={`${index}-${issue}`} variant="body2">
                    • {issue}
                  </Typography>
                ))}
              </Alert>
            )}

            <TableContainer
              sx={{
                maxHeight: 460,
                overflow: "auto",
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
              }}
            >
              <Table size="small" stickyHeader sx={{ minWidth: 1500 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={headerCellSx}>Excel Row</TableCell>
                    <TableCell sx={headerCellSx}>S/No</TableCell>
                    <TableCell sx={headerCellSx}>Punch No</TableCell>
                    <TableCell sx={headerCellSx}>Kariger</TableCell>
                    <TableCell sx={headerCellSx}>Cell</TableCell>
                    <TableCell sx={headerCellSx}>FY</TableCell>
                    <TableCell sx={headerCellSx}>Month</TableCell>
                    <TableCell align="right" sx={headerCellSx}>Working Days</TableCell>
                    <TableCell align="right" sx={headerCellSx}>Production</TableCell>
                    <TableCell align="right" sx={headerCellSx}>Day Average</TableCell>
                    <TableCell align="right" sx={headerCellSx}>Efficiency</TableCell>
                    <TableCell sx={headerCellSx}>Grade</TableCell>
                    <TableCell align="right" sx={headerCellSx}>Cost Per Gram</TableCell>
                    <TableCell align="right" sx={headerCellSx}>Cash</TableCell>
                    <TableCell align="right" sx={headerCellSx}>Absentism</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {preview.rows.map((row, index) => (
                    <TableRow
                      key={`${row.sourceRow}-${index}`}
                      hover
                      sx={{ "&:nth-of-type(even)": { bgcolor: "action.hover" } }}
                    >
                      <TableCell sx={cellSx}>{row.sourceRow}</TableCell>
                      <TableCell sx={cellSx}>{row.serialNumber || "—"}</TableCell>
                      <TableCell sx={cellSx}>{row.employeeCode}</TableCell>
                      <TableCell sx={cellSx}>{row.employeeName}</TableCell>
                      <TableCell sx={cellSx}>{row.cell || "—"}</TableCell>
                      <TableCell sx={cellSx}>{row.fiscalYear}</TableCell>
                      <TableCell sx={cellSx}>{row.period}</TableCell>
                      <TableCell align="right" sx={cellSx}>{row.workingDays ?? "—"}</TableCell>
                      <TableCell align="right" sx={cellSx}>{row.production}</TableCell>
                      <TableCell align="right" sx={cellSx}>{row.dayAverage ?? "—"}</TableCell>
                      <TableCell align="right" sx={cellSx}>{row.efficiency ?? "—"}</TableCell>
                      <TableCell sx={cellSx}>
                        {[row.grade, row.gradeLabel].filter(Boolean).join(" / ") || "—"}
                      </TableCell>
                      <TableCell align="right" sx={cellSx}>{row.costPerGram ?? "—"}</TableCell>
                      <TableCell align="right" sx={cellSx}>{row.cash ?? "—"}</TableCell>
                      <TableCell align="right" sx={cellSx}>
                        {row.absenteeism ?? "—"}
                        {row.absenteeismGrade ? ` (${row.absenteeismGrade})` : ""}
                      </TableCell>
                    </TableRow>
                  ))}
                  {preview.rows.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={15} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No preview rows are available.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        </Paper>
      )}

      {/* Import history */}
      <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            mb: 1.25,
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Recent Imports
          </Typography>
          {history.data && (
            <Chip size="small" label={`${history.data.length} batches`} variant="outlined" />
          )}
        </Stack>
        {history.isError && (
          <Alert severity="error">{getErrorMessage(history.error)}</Alert>
        )}
        {history.isLoading && (
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", py: 1 }}
          >
            <CircularProgress size={16} />
            <Typography variant="body2" color="text.secondary">
              Loading import history…
            </Typography>
          </Stack>
        )}
        {history.data?.length === 0 && !history.isLoading && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
            No workbooks imported yet.
          </Typography>
        )}
        {!!history.data?.length && (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={headerCellSx}>Workbook</TableCell>
                  <TableCell align="right" sx={headerCellSx}>Rows</TableCell>
                  <TableCell align="right" sx={headerCellSx}>Batch ID</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {history.data.map((batch) => (
                  <TableRow key={batch.id} hover>
                    <TableCell sx={{ ...cellSx, whiteSpace: "normal" }}>
                      {batch.fileName}
                    </TableCell>
                    <TableCell align="right" sx={cellSx}>{batch.rowCount}</TableCell>
                    <TableCell align="right" sx={cellSx}>{batch.id}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Stack>
  );
}
