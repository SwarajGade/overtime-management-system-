import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Paper, Stack, Typography } from "@mui/material";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage } from "../../../utils/errorUtils";
import { employeeEvaluationApi, type EvaluationPreview, type EvaluationReport } from "../api/employeeEvaluationApi";
import EvaluationReportCard from "../components/EvaluationReportCard";

export default function EmployeeEvaluationPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const reportId = id && /^\d+$/.test(id) ? Number(id) : null;
  const client = useQueryClient();
  const [file,setFile] = useState<File | null>(null);
  const [preview,setPreview] = useState<EvaluationPreview | null>(null);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");
  const recent = useQuery({
    queryKey: ["performance","evaluation-recent"],
    queryFn: ({ signal }) => employeeEvaluationApi.recent(signal),
  });
  const report = useQuery({
    queryKey: ["performance","evaluation-report",reportId],
    queryFn: ({ signal }) => employeeEvaluationApi.report(reportId!,signal),
    enabled: reportId !== null,
  });
  const template = useMutation({
    mutationFn: employeeEvaluationApi.template,
    onSuccess: blob => {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "performance-evaluation-template.xlsx";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url),1000);
    },
    onError: reason => setError(getErrorMessage(reason)),
  });
  const previewMutation = useMutation({
    mutationFn: employeeEvaluationApi.preview,
    onSuccess: result => setPreview(result),
    onError: reason => setError(getErrorMessage(reason)),
  });
  const confirm = useMutation({
    mutationFn: ({ workbook,hash }: { workbook: File; hash: string }) =>
      employeeEvaluationApi.confirm(workbook,hash),
    onSuccess: async result => {
      setFile(null);
      setPreview(null);
      setMessage(result.alreadyImported ? "This exact evaluation was imported already."
        : "Evaluation imported successfully.");
      await client.invalidateQueries({ queryKey: ["performance","evaluation-recent"] });
      navigate(`/performance/evaluations/${result.reportId}`);
    },
    onError: reason => setError(getErrorMessage(reason)),
  });
  const busy = template.isPending || previewMutation.isPending || confirm.isPending;

  function chooseFile(next: File | null) {
    setFile(null); setPreview(null); setError(""); setMessage("");
    if (!next) return;
    if (!next.name.toLowerCase().endsWith(".xlsx") || next.size === 0 || next.size > 10 * 1024 * 1024) {
      setError("Select a nonempty .xlsx workbook up to 10 MB.");
      return;
    }
    setFile(next);
  }

  const previewReport: EvaluationReport | null = preview ? {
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
  } : null;

  return <Stack spacing={3} sx={{ maxWidth: 1200, mx: "auto" }}>
    <Stack className="no-print" direction="row" spacing={2} sx={{ alignItems: "center", flexWrap: "wrap" }}>
      <Button component={Link} to="/performance">Back to Performance Reports</Button>
      {(report.data || previewReport) && <Button onClick={() => window.print()}>Print Report</Button>}
    </Stack>
    <Typography className="no-print" variant="h4" sx={{ fontWeight: 700 }}>Employee Performance Evaluation</Typography>
    <Typography className="no-print" color="text.secondary">
      Download the Excel template, enter one employee’s criteria and scored marks, then preview the report before importing.
    </Typography>
    {error && <Alert className="no-print" severity="error" onClose={() => setError("")}>{error}</Alert>}
    {message && <Alert className="no-print" severity="success" onClose={() => setMessage("")}>{message}</Alert>}
    <Paper className="no-print" variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button variant="outlined" disabled={busy} onClick={() => { setError(""); template.mutate(); }}>
            Download Excel Template
          </Button>
          <Button component="label" variant="outlined" disabled={busy}>Select Excel File
            <input type="file" accept=".xlsx" hidden disabled={busy}
              onChange={event => { chooseFile(event.target.files?.[0] ?? null); event.target.value = ""; }} />
          </Button>
          <Button variant="contained" disabled={!file || busy} onClick={() => {
            if (file) { setError(""); setPreview(null); previewMutation.mutate(file); }
          }}>{previewMutation.isPending ? "Reading..." : "Preview Evaluation"}</Button>
          {file && <Button disabled={busy} onClick={() => chooseFile(null)}>Clear File</Button>}
        </Stack>
        {file && <Typography variant="body2">Selected: {file.name}</Typography>}
        {preview && <>
          {preview.existingId && <Alert severity="info">This exact workbook was imported already.</Alert>}
          {preview.issues.length > 0 && <Alert severity="error">
            {preview.issues.map((issue,index) => <div key={index}>{issue}</div>)}
          </Alert>}
          <Button variant="contained" disabled={!file || busy || (preview.issues.length > 0 && !preview.existingId)}
            onClick={() => { if (file) { setError(""); confirm.mutate({ workbook: file, hash: preview.fileHash }); } }}>
            {confirm.isPending ? "Importing..." : preview.existingId ? "Open Existing Report" : "Confirm Import"}
          </Button>
        </>}
      </Stack>
    </Paper>
    {previewReport && <>
      <Typography variant="h6">Report Preview</Typography>
      <EvaluationReportCard report={previewReport} />
    </>}
    {reportId !== null && report.isPending && <Typography>Loading report...</Typography>}
    {report.isError && <Alert severity="error">{getErrorMessage(report.error)}</Alert>}
    {report.data && !previewReport && <EvaluationReportCard report={report.data} />}
    <Paper className="no-print" variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
      <Typography variant="h6" gutterBottom>Recent Evaluation Reports</Typography>
      {recent.isError && <Alert severity="error">{getErrorMessage(recent.error)}</Alert>}
      {recent.data?.length === 0 && <Typography color="text.secondary">No evaluations imported yet.</Typography>}
      <Stack spacing={1}>{recent.data?.map(item => <Button key={item.id} component={Link}
        to={`/performance/evaluations/${item.id}`} sx={{ justifyContent: "flex-start" }}>
        {item.employeeCode} · {item.employeeName} · {item.month}/{item.year} · {item.totalScored}/{item.totalMarks}
      </Button>)}</Stack>
    </Paper>
    <style>{`@media print { .no-print, nav, header { display: none !important; } body, main { background: white !important; } main { padding: 0 !important; } }`}</style>
  </Stack>;
}
