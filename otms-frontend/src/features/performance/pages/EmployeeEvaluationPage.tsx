import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage } from "../../../utils/errorUtils";
import {
  employeeEvaluationApi,
  type EvaluationPreview,
  type EvaluationReport,
} from "../api/employeeEvaluationApi";
import EvaluationReportCard from "../components/EvaluationReportCard";

const historyCellSx = {
  px: 1.25,
  py: 0.9,
  fontSize: "0.82rem",
};

const historyHeaderCellSx = {
  ...historyCellSx,
  fontWeight: 700,
  bgcolor: "background.default",
};

export default function EmployeeEvaluationPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const reportId = id && /^\d+$/.test(id) ? Number(id) : null;
  const client = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<EvaluationPreview | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const recent = useQuery({
    queryKey: ["performance", "evaluation-recent"],
    queryFn: ({ signal }) => employeeEvaluationApi.recent(signal),
  });

  const report = useQuery({
    queryKey: ["performance", "evaluation-report", reportId],
    queryFn: ({ signal }) => employeeEvaluationApi.report(reportId!, signal),
    enabled: reportId !== null,
  });

  const template = useMutation({
    mutationFn: employeeEvaluationApi.template,
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "performance-evaluation-template.xlsx";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    onError: (reason) => setError(getErrorMessage(reason)),
  });

  const previewMutation = useMutation({
    mutationFn: employeeEvaluationApi.preview,
    onSuccess: (result) => setPreview(result),
    onError: (reason) => setError(getErrorMessage(reason)),
  });

  const confirm = useMutation({
    mutationFn: ({ workbook, hash }: { workbook: File; hash: string }) =>
      employeeEvaluationApi.confirm(workbook, hash),
    onSuccess: async (result) => {
      setFile(null);
      setPreview(null);
      setMessage(
        result.alreadyImported
          ? "This exact evaluation was imported already."
          : "Evaluation imported successfully.",
      );
      await client.invalidateQueries({
        queryKey: ["performance", "evaluation-recent"],
      });
      navigate(`/performance/evaluations/${result.reportId}`);
    },
    onError: (reason) => setError(getErrorMessage(reason)),
  });

  const busy =
    template.isPending || previewMutation.isPending || confirm.isPending;

  function chooseFile(next: File | null) {
    setFile(null);
    setPreview(null);
    setError("");
    setMessage("");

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

  const previewReport: EvaluationReport | null = preview
    ? {
      summary: {
        id: preview.existingId ?? 0,
        employeeCode: preview.evaluation.employeeCode,
        employeeName: preview.employeeName || "Employee not found",
        year: preview.evaluation.year,
        month: preview.evaluation.month,
        quarter: preview.evaluation.quarter,
        rank: preview.evaluation.rank,
        cell: preview.cell,
        designation: preview.designation,
        remarks: preview.evaluation.remarks,
        totalMarks: preview.evaluation.totalMarks,
        totalScored: preview.evaluation.totalScored,
        percentage: preview.evaluation.percentage,
      },
      scores: preview.evaluation.scores,
    }
    : null;

  const canConfirm =
    !!file &&
    !!preview &&
    !busy &&
    (preview.issues.length === 0 || !!preview.existingId);

  return (
    <Stack spacing={2} sx={{ width: "100%", maxWidth: 1200, mx: "auto" }}>
      {/* Compact page header and report actions */}
      <Stack
        className="no-print"
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{ alignItems: { xs: "stretch", sm: "center" }, justifyContent: "space-between" }}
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
            Employee Performance Evaluation
          </Typography>
        </Box>

        {(report.data || previewReport) && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintOutlinedIcon />}
            onClick={() => window.print()}
          >
            Print Report
          </Button>
        )}
      </Stack>

      {error && (
        <Alert className="no-print" severity="error" onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {message && (
        <Alert
          className="no-print"
          severity="success"
          onClose={() => setMessage("")}
          icon={<CheckCircleOutlineOutlinedIcon />}
        >
          {message}
        </Alert>
      )}

      {/* Import controls */}
      <Paper
        className="no-print"
        variant="outlined"
        sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2 }}
      >
        <Stack spacing={1.5}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={1.5}
            sx={{ alignItems: { xs: "stretch", md: "center" }, justifyContent: "space-between" }}
          >
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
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
                  setMessage("");
                  setPreview(null);
                  previewMutation.mutate(file);
                }}
              >
                {previewMutation.isPending ? "Reading…" : "Preview Evaluation"}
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
                Upload one employee evaluation workbook (.xlsx, maximum 10 MB).
              </Typography>
            )}
          </Stack>

          {busy && (
            <>
              <Divider />
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <CircularProgress size={15} />
                <Typography variant="caption" color="text.secondary">
                  {template.isPending
                    ? "Preparing template…"
                    : previewMutation.isPending
                      ? "Reading and validating workbook…"
                      : "Importing evaluation…"}
                </Typography>
              </Stack>
            </>
          )}

          {preview && (
            <>
              <Divider />
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                sx={{ alignItems: { xs: "stretch", sm: "center" }, justifyContent: "space-between" }}
              >
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    Evaluation Preview
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {preview.evaluation.employeeCode} · {preview.employeeName || "Employee not found"}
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
                    confirm.mutate({ workbook: file, hash: preview.fileHash });
                  }}
                >
                  {confirm.isPending
                    ? "Importing…"
                    : preview.existingId
                      ? "Open Existing Report"
                      : "Confirm Import"}
                </Button>
              </Stack>

              {preview.existingId && (
                <Alert severity="info" sx={{ py: 0.25 }}>
                  This exact workbook was imported already. Opening it will not create duplicate records.
                </Alert>
              )}
              {preview.issues.length > 0 && (
                <Alert severity="error" sx={{ py: 0.25 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {preview.issues.length} validation issue(s) found. Resolve them in Excel and preview again.
                  </Typography>
                  {preview.issues.map((issue, index) => (
                    <Typography key={`${index}-${issue}`} variant="body2">
                      • {issue}
                    </Typography>
                  ))}
                </Alert>
              )}
            </>
          )}
        </Stack>
      </Paper>

      {/* Evaluation report preview */}
      {previewReport && (
        <Box>
          <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 700 }}>
            Report Preview
          </Typography>
          <EvaluationReportCard report={previewReport} />
        </Box>
      )}

      {reportId !== null && report.isPending && (
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <CircularProgress size={16} />
          <Typography variant="body2" color="text.secondary">
            Loading report…
          </Typography>
        </Stack>
      )}
      {report.isError && <Alert severity="error">{getErrorMessage(report.error)}</Alert>}
      {report.data && !previewReport && <EvaluationReportCard report={report.data} />}

      {/* Recent evaluation reports */}
      <Paper
        className="no-print"
        variant="outlined"
        sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2 }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: "center", justifyContent: "space-between", mb: 1.25 }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Recent Evaluation Reports
          </Typography>
          {recent.data && (
            <Chip
              size="small"
              variant="outlined"
              label={`${recent.data.length} reports`}
            />
          )}
        </Stack>

        {recent.isError && <Alert severity="error">{getErrorMessage(recent.error)}</Alert>}
        {recent.isLoading && (
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", py: 1 }}>
            <CircularProgress size={16} />
            <Typography variant="body2" color="text.secondary">
              Loading evaluation history…
            </Typography>
          </Stack>
        )}
        {recent.data?.length === 0 && !recent.isLoading && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
            No evaluations imported yet.
          </Typography>
        )}
        {!!recent.data?.length && (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={historyHeaderCellSx}>Employee</TableCell>
                  <TableCell sx={historyHeaderCellSx}>Period</TableCell>
                  <TableCell align="right" sx={historyHeaderCellSx}>
                    Score
                  </TableCell>
                  <TableCell align="right" sx={historyHeaderCellSx}>
                    Action
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recent.data.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell sx={historyCellSx}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {item.employeeName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.employeeCode}
                      </Typography>
                    </TableCell>
                    <TableCell sx={historyCellSx}>
                      {item.month}/{item.year}
                    </TableCell>
                    <TableCell align="right" sx={historyCellSx}>
                      {item.totalScored}/{item.totalMarks}
                    </TableCell>
                    <TableCell align="right" sx={historyCellSx}>
                      <Button
                        component={Link}
                        to={`/performance/evaluations/${item.id}`}
                        size="small"
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <style>{`@media print { .no-print, nav, header { display: none !important; } body, main { background: white !important; } main { padding: 0 !important; } }`}</style>
    </Stack>
  );
}
