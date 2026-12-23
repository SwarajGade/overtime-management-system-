import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import { getErrorMessage } from "../../../utils/errorUtils";

interface Props {
  importOpen: boolean;
  setImportOpen: (value: boolean) => void;
  importEmployees: {
    isError: boolean;
    error: unknown;
    isPending: boolean;
    mutate: () => void;
  };
  importResult: {
    created: number;
    skipped: number;
    warnings: string[];
  } | null;
  importFile: File | null;
  setImportFile: (value: File | null) => void;
}

export default function ImportEmployeesDialog({
  importOpen,
  setImportOpen,
  importEmployees,
  importResult,
  importFile,
  setImportFile,
}: Props) {
  function closeDialog() {
    if (!importEmployees.isPending) {
      setImportOpen(false);
    }
  }

  return (
    <Dialog open={importOpen} fullWidth maxWidth="sm" onClose={closeDialog}>
      <DialogTitle>Import employees from Excel</DialogTitle>

      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2">
            Sheet1 must contain DEP, Punch No, Main Kariger, and Kariger Name
            in columns A–D. Enter a department code in DEP for every employee
            row. One file can contain multiple departments.
          </Typography>

          {importEmployees.isError && (
            <Alert severity="error">
              {getErrorMessage(importEmployees.error)}
            </Alert>
          )}

          {importResult && (
            <Alert severity="success">
              Created {importResult.created} employees. Skipped{" "}
              {importResult.skipped}.
            </Alert>
          )}

          {importResult && importResult.warnings.length > 0 && (
            <Paper
              variant="outlined"
              sx={{ p: 2, maxHeight: 240, overflow: "auto" }}
            >
              <Typography variant="subtitle2">
                Items needing review ({importResult.warnings.length})
              </Typography>

              {importResult.warnings.map((warning, index) => (
                <Typography key={index} variant="body2">
                  {warning}
                </Typography>
              ))}
            </Paper>
          )}

          <Button
            component="label"
            variant="outlined"
            disabled={importEmployees.isPending}
          >
            {importFile?.name ?? "Choose .xlsx file"}
            <input
              hidden
              type="file"
              accept=".xlsx"
              disabled={importEmployees.isPending}
              onChange={(event) =>
                setImportFile(event.target.files?.[0] ?? null)
              }
            />
          </Button>
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button disabled={importEmployees.isPending} onClick={closeDialog}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={importEmployees.isPending || !importFile}
          onClick={() => importEmployees.mutate()}
        >
          {importEmployees.isPending ? "Importing…" : "Import"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}