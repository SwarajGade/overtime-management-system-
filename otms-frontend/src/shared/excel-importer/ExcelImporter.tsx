import { useEffect, useRef, useState } from "react";
import type { DragEvent } from "react";
import {
  Alert, Box, Button, CircularProgress, Divider, LinearProgress,
  MenuItem, Paper, Stack, TextField, Typography,
} from "@mui/material";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ExcelPreviewTable from "./ExcelPreviewTable";
import { previewExcel } from "./excelImporterApi";
import type { ExcelImporterProps, ExcelPreviewResponse } from "./excelImporter.types";
import { getErrorMessage } from "../../utils/errorUtils";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const EMPTY_COLUMNS: readonly string[] = [];
const ACCEPT = ".xlsx,.xls,.html,.htm";

export default function ExcelImporter({
  title = "Excel Importer",
  requiredColumns = EMPTY_COLUMNS,
  onImport,
}: ExcelImporterProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const importLock = useRef(false);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ExcelPreviewResponse | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [headerRow, setHeaderRow] = useState("1");
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);

  useEffect(() => () => requestRef.current?.abort(), []);

  function reset() {
    requestRef.current?.abort();
    requestRef.current = null;
    setFile(null);
    setPreview(null);
    setSheetNames([]);
    setSheetIndex(0);
    setHeaderRow("1");
    setError("");
    setCompleted(false);
    setLoading(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function loadPreview(
    selectedFile: File, selectedSheet: number, selectedHeader: number, page = 0,
  ) {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError("");
    try {
      const result = await previewExcel(selectedFile, {
        sheetIndex: selectedSheet, headerRow: selectedHeader, page, requiredColumns,
      }, controller.signal);
      if (requestRef.current !== controller || controller.signal.aborted) return;
      setPreview(result);
      setSheetNames(result.sheetNames);
      setSheetIndex(result.sheetIndex);
    } catch (err) {
      if (requestRef.current !== controller || controller.signal.aborted) return;
      setPreview(null);
      setError(getErrorMessage(err));
    } finally {
      if (requestRef.current === controller && !controller.signal.aborted) {
        setLoading(false);
        requestRef.current = null;
      }
    }
  }

  function selectFile(selectedFile?: File) {
    if (!selectedFile || importLock.current) return;
    reset();
    if (!/\.(xlsx|xls|html|htm)$/i.test(selectedFile.name)) {
      setError("Select an XLSX, XLS, HTML or HTM report.");
      return;
    }
    if (selectedFile.size === 0 || selectedFile.size > MAX_FILE_BYTES) {
      setError("Select a non-empty file no larger than 10 MB.");
      return;
    }
    setFile(selectedFile);
    void loadPreview(selectedFile, 0, 1);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length !== 1) {
      setError("Select one file at a time.");
      return;
    }
    selectFile(event.dataTransfer.files[0]);
  }

  const numericHeader = Number(headerRow);
  const validHeader = /^\d+$/.test(headerRow) && Number.isInteger(numericHeader)
    && numericHeader >= 1 && numericHeader <= 100;
  const busy = loading || importing;
  const currentPreview = preview !== null && preview.headerRow === numericHeader
    && preview.sheetIndex === sheetIndex && validHeader;
  const canImport = Boolean(onImport && file && preview && currentPreview
    && preview.totalRows > 0 && preview.headers.some((header) => header.trim())
    && preview.missingColumns.length === 0
    && preview.duplicateColumns.length === 0 && !busy && !completed && !error);

  async function confirmImport() {
    if (!canImport || !file || !preview || !onImport || importLock.current) return;
    importLock.current = true;
    setImporting(true);
    setError("");
    try {
      await onImport(file, preview);
      setCompleted(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      importLock.current = false;
      setImporting(false);
    }
  }

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 2 }}>
      <Stack spacing={2}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>{title}</Typography>
        <Box
          onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            if (busy) { event.preventDefault(); setDragging(false); return; }
            handleDrop(event);
          }}
          sx={{
            border: "2px dashed", borderColor: dragging ? "primary.main" : "divider",
            bgcolor: dragging ? "action.hover" : "background.default",
            borderRadius: 2, p: 3, textAlign: "center",
          }}
        >
          <Stack spacing={1} sx={{ alignItems: "center" }}>
            <UploadFileOutlinedIcon color="primary" sx={{ fontSize: 36 }} />
            <Typography sx={{ fontWeight: 600 }}>Drop an Excel report here</Typography>
            <Typography variant="body2" color="text.secondary">
              XLSX, XLS, HTML or HTM · Maximum 10 MB
            </Typography>
            <Button variant="contained" disabled={busy} onClick={() => inputRef.current?.click()}>
              Select file
            </Button>
            <input
              hidden ref={inputRef} type="file" accept={ACCEPT}
              onChange={(event) => selectFile(event.target.files?.[0])}
            />
          </Stack>
        </Box>

        {file && (
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <DescriptionOutlinedIcon color="action" />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: 500 }} title={file.name}>{file.name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {(file.size / 1024).toFixed(1)} KB
                </Typography>
              </Box>
              <Button disabled={importing} onClick={reset}>Remove</Button>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <TextField
                select size="small" label="Worksheet / table" value={sheetIndex}
                disabled={busy || !sheetNames.length} sx={{ flex: 1, minWidth: 180 }}
                onChange={(event) => {
                  setSheetIndex(Number(event.target.value));
                }}
              >
                {sheetNames.length === 0 && <MenuItem value={0}>First sheet</MenuItem>}
                {sheetNames.map((name, index) => (
                  <MenuItem key={index} value={index}>{name}</MenuItem>
                ))}
              </TextField>
              <TextField
                size="small" label="Header row" type="number" value={headerRow}
                error={!validHeader} disabled={busy}
                slotProps={{ htmlInput: { min: 1, max: 100, step: 1 } }}
                onChange={(event) => { setHeaderRow(event.target.value); }}
                sx={{ width: { xs: "100%", sm: 150 } }}
              />
              <Button
                variant="outlined" disabled={busy || !validHeader}
                onClick={() => void loadPreview(file, sheetIndex, numericHeader)}
              >
                Refresh preview
              </Button>
            </Stack>
          </Stack>
        )}
        {loading && <LinearProgress aria-label="Reading Excel report" />}
        {error && <Alert severity="error">{error}</Alert>}
        {completed && <Alert severity="success">Import action completed.</Alert>}

        {preview && currentPreview && (
          <>
            <Divider />
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
              <Typography sx={{ fontWeight: 600 }}>Data preview</Typography>
              <Typography variant="body2" color="text.secondary">
                {preview.totalRows.toLocaleString()} rows · {preview.headers.length} columns
              </Typography>
            </Stack>
            {!preview.headers.some((header) => header.trim()) && (
              <Alert severity="warning">The selected header row is empty. Choose the correct header row.</Alert>
            )}
            {!!preview.missingColumns.length && (
              <Alert severity="error">Missing required columns: {preview.missingColumns.join(", ")}</Alert>
            )}
            {!!preview.duplicateColumns.length && (
              <Alert severity="error">Duplicate headers: {preview.duplicateColumns.join(", ")}</Alert>
            )}
            <ExcelPreviewTable
              preview={preview} loading={busy}
              onPageChange={(page) => {
                if (file) void loadPreview(file, sheetIndex, numericHeader, page);
              }}
            />
            {onImport ? (
              <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
                <Button
                  variant="contained" disabled={!canImport}
                  onClick={() => void confirmImport()}
                  startIcon={importing ? <CircularProgress size={16} /> : undefined}
                >
                  {importing ? "Importing…" : "Confirm import"}
                </Button>
              </Stack>
            ) : (
              <Alert severity="info">Preview only. No records are saved to the database.</Alert>
            )}
          </>
        )}
      </Stack>
    </Paper>
  );
}
