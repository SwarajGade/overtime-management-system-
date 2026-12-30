import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert, Button, Paper, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography,
} from "@mui/material";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../../../utils/errorUtils";
import {
  employeePerformanceImportApi,
  type PerformanceImportPreview,
} from "../api/employeePerformanceImportApi";

export default function ImportEmployeePerformancePage() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PerformanceImportPreview | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const history = useQuery({
    queryKey: ["performance", "employee-import-history"],
    queryFn: ({ signal }) => employeePerformanceImportApi.history(signal),
  });
  const previewMutation = useMutation({
    mutationFn: employeePerformanceImportApi.preview,
    onSuccess: setPreview,
    onError: reason => setError(getErrorMessage(reason)),
  });
  const confirmMutation = useMutation({
    mutationFn: ({ workbook, hash }: { workbook: File; hash: string }) =>
      employeePerformanceImportApi.confirm(workbook, hash),
    onSuccess: async result => {
      setSuccess(result.alreadyImported
        ? "This workbook was imported already; no rows were added again."
        : `Imported ${result.rowCount} employee performance rows.`);
      setFile(null);
      setPreview(null);
      await queryClient.invalidateQueries({ queryKey: ["performance", "employee-import-history"] });
    },
    onError: reason => setError(getErrorMessage(reason)),
  });
  const busy = previewMutation.isPending || confirmMutation.isPending;

  function chooseFile(next: File | null) {
    setFile(null);
    setPreview(null);
    setError("");
    setSuccess("");
    if (!next) return;
    if (!next.name.toLowerCase().endsWith(".xlsx") || next.size === 0 || next.size > 10 * 1024 * 1024) {
      setError("Select a nonempty .xlsx workbook up to 10 MB.");
      return;
    }
    setFile(next);
  }

  return <Stack spacing={3} sx={{ maxWidth: 1200, mx: "auto" }}>
    <Button component={Link} to="/performance" sx={{ alignSelf: "flex-start" }}>Back to Performance Reports</Button>
    <Typography variant="h4" sx={{ fontWeight: 700 }}>Import Employee Performance</Typography>
    <Typography color="text.secondary">
      Upload the Excel workbook with Punch No, FY, Month, Production and performance figures.
      Both the row-based sheet shown in your example and the earlier Punch No summary sheet are accepted.
    </Typography>
    {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
    {success && <Alert severity="success" onClose={() => setSuccess("")}>{success}</Alert>}
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button component="label" variant="outlined" disabled={busy}>
            Select Excel File
            <input type="file" accept=".xlsx" hidden disabled={busy}
              onChange={event => { chooseFile(event.target.files?.[0] ?? null); event.target.value = ""; }} />
          </Button>
          <Button variant="contained" disabled={!file || busy} onClick={() => {
            if (!file) return;
            setError(""); setPreview(null); previewMutation.mutate(file);
          }}>{previewMutation.isPending ? "Reading..." : "Preview"}</Button>
          {file && <Button disabled={busy} onClick={() => chooseFile(null)}>Clear File</Button>}
        </Stack>
        {file && <Typography variant="body2">{file.name}</Typography>}
      </Stack>
    </Paper>
    {preview && <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
      <Stack spacing={2}>
        <Typography variant="h6">Preview · {preview.rowCount} rows</Typography>
        {preview.alreadyImported && <Alert severity="info">This exact workbook was imported already.</Alert>}
        {preview.issues.length > 0 && <Alert severity="error">
          {preview.issues.map((issue, index) => <div key={index}>{issue}</div>)}
        </Alert>}
        <TableContainer sx={{ maxHeight: 440, overflowX: "auto" }}><Table size="small" stickyHeader sx={{ minWidth: 1600 }}>
          <TableHead><TableRow>
            <TableCell>Excel Row</TableCell><TableCell>S/No</TableCell>
            <TableCell>Punch No</TableCell><TableCell>Kariger</TableCell>
            <TableCell>Cell</TableCell><TableCell>FY</TableCell><TableCell>Month</TableCell>
            <TableCell align="right">Working Days</TableCell><TableCell align="right">Production</TableCell>
            <TableCell align="right">Day Average</TableCell><TableCell align="right">Efficiency</TableCell>
            <TableCell>Grade</TableCell><TableCell align="right">Cost Per Gram</TableCell>
            <TableCell align="right">Cash</TableCell><TableCell align="right">Absentism</TableCell>
          </TableRow></TableHead>
          <TableBody>{preview.rows.map((row, index) => <TableRow key={`${row.sourceRow}-${index}`}>
            <TableCell>{row.sourceRow}</TableCell><TableCell>{row.serialNumber || "—"}</TableCell>
            <TableCell>{row.employeeCode}</TableCell>
            <TableCell>{row.employeeName}</TableCell><TableCell>{row.cell || "—"}</TableCell>
            <TableCell>{row.fiscalYear}</TableCell><TableCell>{row.period}</TableCell>
            <TableCell align="right">{row.workingDays ?? "—"}</TableCell>
            <TableCell align="right">{row.production}</TableCell>
            <TableCell align="right">{row.dayAverage ?? "—"}</TableCell>
            <TableCell align="right">{row.efficiency ?? "—"}</TableCell>
            <TableCell>{[row.grade, row.gradeLabel].filter(Boolean).join(" / ") || "—"}</TableCell>
            <TableCell align="right">{row.costPerGram ?? "—"}</TableCell>
            <TableCell align="right">{row.cash ?? "—"}</TableCell>
            <TableCell align="right">{row.absenteeism ?? "—"}
              {row.absenteeismGrade ? ` (${row.absenteeismGrade})` : ""}</TableCell>
          </TableRow>)}</TableBody>
        </Table></TableContainer>
        {preview.rowCount > preview.rows.length && <Typography variant="caption">
          Showing the first {preview.rows.length} rows.
        </Typography>}
        <Button variant="contained" disabled={!file || busy || preview.rowCount === 0 ||
          (preview.issues.length > 0 && !preview.alreadyImported)}
          onClick={() => { if (file) { setError(""); confirmMutation.mutate({ workbook: file, hash: preview.fileHash }); } }}>
          {confirmMutation.isPending ? "Importing..." : preview.alreadyImported ? "Show Existing Import" : "Confirm Import"}
        </Button>
      </Stack>
    </Paper>}
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
      <Typography variant="h6" gutterBottom>Recent Imports</Typography>
      {history.isError && <Alert severity="error">{getErrorMessage(history.error)}</Alert>}
      {history.data?.length === 0 && <Typography color="text.secondary">No workbooks imported yet.</Typography>}
      {history.data?.map(batch => <Typography key={batch.id} variant="body2">
        {batch.fileName} · {batch.rowCount} rows · Batch {batch.id}
      </Typography>)}
    </Paper>
  </Stack>;
}
