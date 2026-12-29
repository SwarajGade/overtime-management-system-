import { useState } from "react";
import {
  Alert, Box, Button, Checkbox, Chip, FormControlLabel, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import PageHeader from "../../../../components/common/PageHeader";
import { getErrorMessage } from "../../../../utils/errorUtils";
import { productionImportApi } from "../api/productionImportApi";
import type { ProductionPreview } from "../types/productionImport.types";
import ManualProductionDialog from "../components/ManualProductionDialog";

export default function ProductionImportPage() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [preview, setPreview] = useState<ProductionPreview | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const history = useQuery({
    queryKey: ["daily-productivity", "import-history"],
    queryFn: ({ signal }) => productionImportApi.history(signal),
  });

  const previewMutation = useMutation({
    mutationFn: productionImportApi.preview,
    onSuccess: (result) => { setPreview(result); setDuplicate(false); },
    onError: (e) => setError(getErrorMessage(e)),
  });
  const confirmMutation = useMutation({
    mutationFn: ({ file, preview, duplicate }: { file: File; preview: ProductionPreview; duplicate: boolean }) =>
      productionImportApi.confirm(file, preview, duplicate),
    onSuccess: async (result) => {
      setSuccess(result.alreadyImported
        ? "This batch was already recorded. No quantities were added again."
        : `Saved ${result.totalEntries} production entries.`);
      setPreview(null);
      setFile(null);
      setDuplicate(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["daily-productivity", "import-history"] }),
        queryClient.invalidateQueries({ queryKey: ["daily-productivity", "rankings"] }),
      ]);
    },
    onError: (e) => setError(getErrorMessage(e)),
  });
  const templateMutation = useMutation({
    mutationFn: productionImportApi.template,
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "daily-productivity-template.xlsx";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    onError: (e) => setError(getErrorMessage(e)),
  });
  const busy = previewMutation.isPending || confirmMutation.isPending;

  function chooseFile(next: File | null) {
    setFile(null); setPreview(null); setError(""); setSuccess(""); setDuplicate(false);
    if (!next) return;
    if (!next.name.toLowerCase().endsWith(".xlsx") || next.size === 0 || next.size > 10 * 1024 * 1024) {
      setError("Select a nonempty .xlsx workbook up to 10 MB."); return;
    }
    setFile(next);
  }

  return (
    <Stack spacing={3}>
      <PageHeader title="Import Daily Production" />
      {manualOpen && <ManualProductionDialog
        onClose={() => setManualOpen(false)}
        onWorkbookReady={(generatedFile) => {
          chooseFile(generatedFile);
          setManualOpen(false);
          previewMutation.mutate(generatedFile);
        }}
      />}
      {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
      {success && <Alert severity="success" onClose={() => setSuccess("")}>{success}</Alert>}
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Enter only newly completed quantities, using Excel or Manual Entry. Confirmed batches add to existing totals.
          </Typography>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <Button variant="outlined" disabled={templateMutation.isPending}
              onClick={() => { setError(""); templateMutation.mutate(); }}>
              Download Excel Template
            </Button>
            <Button component="label" variant="outlined" disabled={busy}>
              Select Excel File
              <input type="file" accept=".xlsx" hidden disabled={busy}
                onChange={(e) => { chooseFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
            </Button>
            <Button variant="contained" disabled={!file || busy || Boolean(preview)}
              onClick={() => {
                if (!file) return;
                setError(""); setSuccess(""); setPreview(null);
                previewMutation.mutate(file);
              }}>
              {previewMutation.isPending ? "Reading..." : "Preview"}
            </Button>
            <Button variant="contained" disabled={busy || Boolean(file) || Boolean(preview)}
              onClick={() => { setError(""); setSuccess(""); setManualOpen(true); }}>
              Manual Entry
            </Button>
            {file && !preview && <Button disabled={busy} onClick={() => chooseFile(null)}>Clear File</Button>}
          </Stack>
          {file && <Typography variant="body2">{file.name}</Typography>}
        </Stack>
      </Paper>
      {preview && (
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
              <Chip label={`Rows: ${preview.totalRows}`} />
              <Chip label={`Entries: ${preview.totalEntries}`} color="primary" />
              <Chip label={`Issues: ${preview.issueCount}`} color={preview.issueCount ? "error" : "success"} />
            </Stack>
            {preview.duplicateFile && (
              <Alert severity="warning">
                This exact workbook has been imported before. Only confirm if it represents genuinely new production.
                <FormControlLabel control={<Checkbox checked={duplicate} onChange={(_,checked) => setDuplicate(checked)} disabled={busy} />}
                  label="I verified this is a distinct additional production batch" />
              </Alert>
            )}
            {preview.issues.length > 0 && (
              <Alert severity="error">
                Correct all issues and upload again.
                {preview.issues.map((issue, i) => (
                  <Typography key={i} component="div" variant="body2">
                    {issue.row ? `Row ${issue.row}: ` : ""}{issue.message}
                  </Typography>
                ))}
                {preview.issueCount > preview.issues.length && <Typography variant="body2">Only the first 200 issues are shown.</Typography>}
              </Alert>
            )}
            <Typography variant="body2" color="text.secondary">
              Showing {preview.entries.length} of {preview.totalEntries} positive production entries.
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead><TableRow>
                  {["Date", "Cell", "Punch No.", "Main Kariger", "Work Name", "Quantity", "Target"].map(h => <TableCell key={h}>{h}</TableCell>)}
                </TableRow></TableHead>
                <TableBody>
                  {preview.entries.map((entry) => (
                    <TableRow key={`${entry.productionDate}-${entry.departmentId}-${entry.mainKarigerId}-${entry.workTypeId}`}>
                      <TableCell>{entry.productionDate}</TableCell><TableCell>{entry.cell}</TableCell>
                      <TableCell>{entry.employeeCode}</TableCell><TableCell>{entry.fullName}</TableCell>
                      <TableCell>{entry.workName}</TableCell><TableCell>{entry.quantity}</TableCell><TableCell>{entry.target}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Stack direction="row" spacing={2} sx={{ justifyContent: "flex-end" }}>
              <Button disabled={busy} onClick={() => { setFile(null); setPreview(null); setError(""); }}>Cancel</Button>
              <Button variant="contained"
                disabled={busy || !file || !preview.totalEntries || preview.issueCount > 0 || (preview.duplicateFile && !duplicate)}
                onClick={() => {
                  if (!file) return;
                  setError("");
                  confirmMutation.mutate({ file, preview, duplicate });
                }}>
                {confirmMutation.isPending ? "Saving..." : "Confirm Incremental Import"}
              </Button>
            </Stack>
          </Stack>
        </Paper>
      )}
      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Recent Import History</Typography>
        {history.isError && <Alert severity="error" action={
          <Button size="small" onClick={() => void history.refetch()}>Retry</Button>
        }>{getErrorMessage(history.error)}</Alert>}
        {history.isPending ? <Typography>Loading history...</Typography> :
          <TableContainer><Table size="small">
            <TableHead><TableRow>
              {["Batch", "File", "Imported At", "Rows", "Entries"].map(h => <TableCell key={h}>{h}</TableCell>)}
            </TableRow></TableHead>
            <TableBody>{(history.data ?? []).map(r => <TableRow key={r.id}>
              <TableCell>{r.id}</TableCell><TableCell>{r.fileName}</TableCell>
              <TableCell>{new Date(r.importedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</TableCell>
              <TableCell>{r.totalRows}</TableCell><TableCell>{r.totalEntries}</TableCell>
            </TableRow>)}</TableBody>
          </Table></TableContainer>}
        {!history.isPending && !history.isError && !history.data?.length && <Typography color="text.secondary">No production batches yet.</Typography>}
      </Paper>
    </Stack>
  );
}
