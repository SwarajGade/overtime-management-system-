import {
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    MenuItem,
    Paper,
    Stack,
    TextField,
    Typography,
} from "@mui/material";
import { getErrorMessage } from "../../../utils/errorUtils";
import type { DepartmentOption } from "../EmployeesPage";

interface Props {
  importOpen: boolean;
  setImportOpen: (value: boolean) => void;
  importEmployees: { isError: boolean; error: unknown; isPending: boolean; mutate: () => void };
  importResult: { created: number; skipped: number; warnings: string[] } | null;
  importDepartment: string;
  setImportDepartment: (value: string) => void;
  departments: { data?: DepartmentOption[] };
  importFile: File | null;
  setImportFile: (value: File | null) => void;
}

export default function ImportEmployeesDialog({
  importOpen,
  setImportOpen,
  importEmployees,
  importResult,
  importDepartment,
  setImportDepartment,
  departments,
  importFile,
  setImportFile,
}: Props) {
  return (
    <Dialog open={importOpen} fullWidth maxWidth="sm" onClose={() => !importEmployees.isPending && setImportOpen(false)}>
      <DialogTitle>Import employees from Excel</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2">Uses Sheet1: Punch No, Main Kariger, and Kariger Name. Repeated monthly rows are imported once per Punch No. Missing names and ambiguous assignments are reported.</Typography>
          {importEmployees.isError && <Alert severity="error">{getErrorMessage(importEmployees.error)}</Alert>}
          {importResult && <Alert severity="success">Created {importResult.created} employees; skipped {importResult.skipped}.</Alert>}
          {!!importResult?.warnings.length && <Paper variant="outlined" sx={{ p: 2, maxHeight: 240, overflow: "auto" }}>
            <Typography variant="subtitle2">Items needing review ({importResult.warnings.length})</Typography>
            {importResult.warnings.map((warning, index) =>
              <Typography key={index} variant="body2">{warning}</Typography>)}
          </Paper>}
          <TextField select label="Department" value={importDepartment}
            onChange={(event) => setImportDepartment(String(event.target.value))}>
            {(departments.data ?? []).filter((item) => item.active).map((item) =>
              <MenuItem key={item.id} value={String(item.id)}>{item.name} ({item.code})</MenuItem>)}
          </TextField>
          <Button component="label" variant="outlined">
            {importFile?.name ?? "Choose .xlsx file"}
            <input hidden type="file" accept=".xlsx" onChange={(event) => setImportFile(event.target.files?.[0] ?? null)} />
          </Button>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={importEmployees.isPending} onClick={() => setImportOpen(false)}>Cancel</Button>
        <Button variant="contained" disabled={importEmployees.isPending || !importFile || !importDepartment}
          onClick={() => importEmployees.mutate()}>Import</Button>
      </DialogActions>
    </Dialog>
  );
}
