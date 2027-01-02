
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";

import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import KeyboardRoundedIcon from "@mui/icons-material/KeyboardRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getErrorMessage } from "../../../../utils/errorUtils";
import { productionImportApi } from "../api/productionImportApi";
import type { ProductionPreview } from "../types/productionImport.types";
import ManualProductionDialog from "../components/ManualProductionDialog";

/* -------------------------------------------------------------------------- */
/*                                  STYLES                                    */
/* -------------------------------------------------------------------------- */

const panelSx = {
  background:
    "linear-gradient(145deg, #0B2450 0%, #071A3A 58%, #06132D 100%)",
  color: "#F5F8FF",
  border: "1px solid rgba(48, 164, 255, 0.68)",
  borderRadius: "15px",
  boxShadow:
    "0 0 14px rgba(0, 132, 255, 0.15), inset 0 0 20px rgba(30, 120, 255, 0.05)",
};

const tableHeadSx = {
  "& .MuiTableCell-root": {
    position: "sticky",
    top: 0,
    zIndex: 1,
    background: "linear-gradient(180deg, #174B87 0%, #0B2C5C 100%)",
    color: "#FFFFFF",
    fontWeight: 800,
    fontSize: 11.5,
    letterSpacing: ".25px",
    borderBottom: "1px solid rgba(66, 180, 255, 0.75)",
    py: 1.25,
    whiteSpace: "nowrap",
  },
};

const tableBodySx = {
  "& .MuiTableCell-root": {
    color: "#EAF4FF",
    borderColor: "rgba(87, 151, 220, 0.22)",
    fontSize: 12,
    py: 1,
  },
  "& .MuiTableRow-root:nth-of-type(odd)": {
    backgroundColor: "rgba(30, 92, 157, 0.16)",
  },
  "& .MuiTableRow-root:hover": {
    backgroundColor: "rgba(35, 145, 255, 0.14)",
  },
};

const primaryButtonSx = {
  minHeight: 42,
  px: 2,
  borderRadius: "9px",
  fontWeight: 800,
  fontSize: 12,
  textTransform: "none",
  whiteSpace: "nowrap",
};

const scrollContainerSx = {
  borderRadius: 2,
  border: "1px solid rgba(65, 160, 255, 0.35)",
  overflowX: "auto",
  "&::-webkit-scrollbar": {
    height: 7,
    width: 7,
  },
  "&::-webkit-scrollbar-thumb": {
    bgcolor: "#319FEF",
    borderRadius: 5,
  },
};

/* -------------------------------------------------------------------------- */
/*                              MAIN COMPONENT                                */
/* -------------------------------------------------------------------------- */

export default function ProductionImportPage() {
  const queryClient = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [preview, setPreview] = useState<ProductionPreview | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /* ------------------------------ IMPORT HISTORY ------------------------- */

  const history = useQuery({
    queryKey: ["daily-productivity", "import-history"],
    queryFn: ({ signal }) => productionImportApi.history(signal),
  });

  /* ------------------------------ PREVIEW -------------------------------- */

  const previewMutation = useMutation({
    mutationFn: productionImportApi.preview,

    onSuccess: (result) => {
      setPreview(result);
      setDuplicate(false);
      setError("");
      setSuccess("");
    },

    onError: (e) => {
      setError(getErrorMessage(e));
    },
  });

  /* ------------------------------ CONFIRM -------------------------------- */

  const confirmMutation = useMutation({
    mutationFn: ({
      file,
      preview,
      duplicate,
    }: {
      file: File;
      preview: ProductionPreview;
      duplicate: boolean;
    }) => productionImportApi.confirm(file, preview, duplicate),

    onSuccess: async (result) => {
      setSuccess(
        result.alreadyImported
          ? "This batch was already recorded. No quantities were added again."
          : `Successfully saved ${result.totalEntries} production entries.`,
      );

      setPreview(null);
      setFile(null);
      setDuplicate(false);
      setError("");

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["daily-productivity", "import-history"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["daily-productivity", "rankings"],
        }),
      ]);
    },

    onError: (e) => {
      setError(getErrorMessage(e));
    },
  });

  /* ------------------------------ TEMPLATE ------------------------------- */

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

    onError: (e) => {
      setError(getErrorMessage(e));
    },
  });

  const busy = previewMutation.isPending || confirmMutation.isPending;

  /* ------------------------------ FILE HANDLING -------------------------- */

  function chooseFile(next: File | null) {
    setFile(null);
    setPreview(null);
    setError("");
    setSuccess("");
    setDuplicate(false);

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

  function runPreview() {
    if (!file) return;

    setError("");
    setSuccess("");
    setPreview(null);

    previewMutation.mutate(file);
  }

  function confirmImport() {
    if (!file || !preview) return;

    setError("");
    confirmMutation.mutate({ file, preview, duplicate });
  }

  /* ---------------------------------------------------------------------- */
  /*                                  RENDER                                */
  /* ---------------------------------------------------------------------- */

  return (
    <Stack
      spacing={1.75}
      sx={{
        width: "100%",
        minWidth: 0,
        pb: 2,
        color: "#F5F8FF",
      }}
    >
      {/* PAGE HEADER */}

      <Box
        sx={{
          px: { xs: 0.5, md: 0.75 },
          py: 0.5,
        }}
      >
        <Typography
          sx={{
            color: "#FFFFFF",
            fontSize: { xs: 20, md: 25 },
            fontWeight: 900,
            letterSpacing: "-0.4px",
            textShadow: "0 0 12px rgba(40, 160, 255, 0.25)",
          }}
        >
          Import Daily Production
        </Typography>

        <Typography
          sx={{
            mt: 0.4,
            color: "#9FC8F3",
            fontSize: 12,
          }}
        >
          Import new production quantities and review previous batches.
        </Typography>
      </Box>

      {/* MANUAL PRODUCTION DIALOG */}

      {manualOpen && (
        <ManualProductionDialog
          onClose={() => setManualOpen(false)}
          onWorkbookReady={(generatedFile) => {
            chooseFile(generatedFile);
            setManualOpen(false);
            previewMutation.mutate(generatedFile);
          }}
        />
      )}

      {/* ERROR MESSAGE */}

      {error && (
        <Alert
          severity="error"
          onClose={() => setError("")}
          sx={{
            borderRadius: 2,
          }}
        >
          {error}
        </Alert>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <Alert
          severity="success"
          onClose={() => setSuccess("")}
          sx={{
            borderRadius: 2,
          }}
        >
          {success}
        </Alert>
      )}

      {/* ------------------------------------------------------------------ */}
      {/*                         PRODUCTION IMPORT                          */}
      {/* ------------------------------------------------------------------ */}

      <Paper
        elevation={0}
        sx={{
          ...panelSx,
          p: { xs: 1.75, md: 2.25 },
          overflow: "hidden",
        }}
      >
        <Stack spacing={1.75}>
          {/* PANEL TITLE */}

          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: "center",
            }}
          >
            <Box
              sx={{
                width: 40,
                height: 40,
                display: "grid",
                placeItems: "center",
                borderRadius: "10px",
                color: "#FFD84D",
                bgcolor: "rgba(255, 216, 77, 0.14)",
                border: "1px solid rgba(255, 216, 77, 0.45)",
                boxShadow: "0 0 12px rgba(255, 200, 50, 0.12)",
                flexShrink: 0,
              }}
            >
              <UploadFileRoundedIcon />
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontWeight: 900,
                  fontSize: 16,
                  color: "#FFFFFF",
                }}
              >
                Production Import
              </Typography>

              <Typography
                sx={{
                  color: "#AFC8E8",
                  fontSize: 11.5,
                }}
              >
                Upload an Excel workbook or enter production quantities manually.
              </Typography>
            </Box>
          </Stack>

          <Typography
            sx={{
              color: "#C5DFFF",
              fontSize: 12.5,
              lineHeight: 1.7,
            }}
          >
            Enter only newly completed quantities. Confirmed batches are added
            to existing production totals.
          </Typography>

          {/* ACTION BUTTONS */}

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.25}
            sx={{
              alignItems: {
                xs: "stretch",
                sm: "center",
              },
              flexWrap: "wrap",
            }}
          >
            {/* DOWNLOAD TEMPLATE */}

            <Button
              variant="outlined"
              startIcon={<DownloadRoundedIcon />}
              disabled={templateMutation.isPending}
              onClick={() => {
                setError("");
                templateMutation.mutate();
              }}
              sx={{
                ...primaryButtonSx,
                color: "#BFE4FF",
                borderColor: "#319BEE",
                "&:hover": {
                  borderColor: "#67C5FF",
                  bgcolor: "rgba(28, 144, 255, 0.12)",
                },
              }}
            >
              {templateMutation.isPending
                ? "Downloading..."
                : "Download Excel Template"}
            </Button>

            {/* SELECT EXCEL */}

            <Button
              component="label"
              variant="outlined"
              startIcon={<UploadFileRoundedIcon />}
              disabled={busy}
              sx={{
                ...primaryButtonSx,
                color: "#BFE4FF",
                borderColor: "#319BEE",
                "&:hover": {
                  borderColor: "#67C5FF",
                  bgcolor: "rgba(28, 144, 255, 0.12)",
                },
              }}
            >
              Select Excel File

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

            {/* PREVIEW */}

            <Button
              variant="contained"
              startIcon={<VisibilityRoundedIcon />}
              disabled={!file || busy || Boolean(preview)}
              onClick={runPreview}
              sx={{
                ...primaryButtonSx,
                color: "#FFFFFF",
                background: "linear-gradient(135deg, #1688F5, #0759C8)",
                boxShadow: "0 0 12px rgba(22, 136, 245, 0.25)",
                "&:hover": {
                  background: "linear-gradient(135deg, #35A5FF, #0870E8)",
                },
                "&.Mui-disabled": {
                  color: "rgba(255,255,255,.45)",
                  background: "rgba(22, 100, 170, 0.35)",
                },
              }}
            >
              {previewMutation.isPending ? "Reading..." : "Preview"}
            </Button>

            {/* MANUAL ENTRY */}

            <Button
              variant="contained"
              startIcon={<KeyboardRoundedIcon />}
              disabled={busy || Boolean(file) || Boolean(preview)}
              onClick={() => {
                setError("");
                setSuccess("");
                setManualOpen(true);
              }}
              sx={{
                ...primaryButtonSx,
                color: "#241700",
                background: "linear-gradient(135deg, #FFE88A, #E9A91C)",
                boxShadow: "0 0 12px rgba(255, 190, 40, 0.25)",
                "&:hover": {
                  background: "linear-gradient(135deg, #FFF0B2, #FFC43D)",
                },
                "&.Mui-disabled": {
                  color: "rgba(255,255,255,.45)",
                  background: "rgba(150, 110, 30, 0.25)",
                },
              }}
            >
              Manual Entry
            </Button>
          </Stack>

          {/* SELECTED FILE */}

          {file && (
            <Box
              sx={{
                p: 1.25,
                borderRadius: 2,
                display: "flex",
                alignItems: "center",
                gap: 1.25,
                minWidth: 0,
                bgcolor: "rgba(24, 133, 231, 0.14)",
                border: "1px solid rgba(67, 169, 255, 0.4)",
              }}
            >
              <DescriptionRoundedIcon
                sx={{
                  color: "#64C7FF",
                  flexShrink: 0,
                }}
              />

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  noWrap
                  title={file.name}
                  sx={{
                    color: "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {file.name}
                </Typography>

                <Typography
                  sx={{
                    color: "#9DBCE0",
                    fontSize: 10.5,
                  }}
                >
                  {(file.size / 1024).toFixed(1)} KB
                </Typography>
              </Box>

              <Button
                size="small"
                color="inherit"
                startIcon={<DeleteOutlineRoundedIcon />}
                disabled={busy}
                onClick={() => chooseFile(null)}
                sx={{
                  color: "#FFB6C0",
                  fontSize: 11,
                  textTransform: "none",
                  flexShrink: 0,
                }}
              >
                Clear
              </Button>
            </Box>
          )}

          {templateMutation.isPending && (
            <LinearProgress
              sx={{
                borderRadius: 5,
                bgcolor: "#102C54",
                "& .MuiLinearProgress-bar": {
                  bgcolor: "#35CAFF",
                },
              }}
            />
          )}
        </Stack>
      </Paper>

      {/* ------------------------------------------------------------------ */}
      {/*                            IMPORT PREVIEW                          */}
      {/* ------------------------------------------------------------------ */}

      {preview && (
        <Paper
          elevation={0}
          sx={{
            ...panelSx,
            p: { xs: 1.5, md: 2 },
          }}
        >
          <Stack spacing={2}>
            {/* PREVIEW HEADER */}

            <Stack
              direction="row"
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 1,
              }}
            >
              <Typography
                sx={{
                  fontWeight: 900,
                  fontSize: 16,
                  color: "#FFFFFF",
                }}
              >
                <VisibilityRoundedIcon
                  sx={{
                    color: "#FFD84D",
                    verticalAlign: "middle",
                    mr: 0.75,
                  }}
                />
                Import Preview
              </Typography>

              <Chip
                size="small"
                label={preview.fileName}
                icon={<DescriptionRoundedIcon />}
                sx={{
                  maxWidth: "100%",
                  color: "#CBE7FF",
                  bgcolor: "rgba(38, 139, 232, 0.15)",
                  border: "1px solid rgba(67, 169, 255, 0.35)",
                  "& .MuiChip-label": {
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  },
                }}
              />
            </Stack>

            {/* SUMMARY CHIPS */}

            <Stack
              direction="row"
              spacing={1}
              sx={{
                flexWrap: "wrap",
                gap: 1,
              }}
            >
              <Chip
                label={`Rows: ${preview.totalRows}`}
                sx={{
                  color: "#BDE4FF",
                  bgcolor: "rgba(25, 137, 255, 0.16)",
                  border: "1px solid rgba(51, 165, 255, 0.5)",
                  fontWeight: 800,
                }}
              />

              <Chip
                label={`Entries: ${preview.totalEntries}`}
                sx={{
                  color: "#9CFFC0",
                  bgcolor: "rgba(41, 205, 105, 0.13)",
                  border: "1px solid rgba(66, 224, 126, 0.45)",
                  fontWeight: 800,
                }}
              />

              <Chip
                label={`Issues: ${preview.issueCount}`}
                sx={{
                  color: preview.issueCount ? "#FFB3BE" : "#9CFFC0",
                  bgcolor: preview.issueCount
                    ? "rgba(255, 75, 105, 0.13)"
                    : "rgba(41, 205, 105, 0.13)",
                  border: preview.issueCount
                    ? "1px solid rgba(255, 95, 120, 0.45)"
                    : "1px solid rgba(66, 224, 126, 0.45)",
                  fontWeight: 800,
                }}
              />
            </Stack>

            {/* DUPLICATE FILE WARNING */}

            {preview.duplicateFile && (
              <Alert
                severity="warning"
                sx={{
                  bgcolor: "rgba(255, 174, 30, 0.10)",
                  color: "#FFE4A3",
                  border: "1px solid rgba(255, 190, 50, 0.4)",
                  "& .MuiAlert-icon": {
                    color: "#FFD45B",
                  },
                }}
              >
                This exact workbook has been imported before. Only confirm if it
                represents genuinely new production.

                <FormControlLabel
                  sx={{ display: "flex", mt: 0.5 }}
                  control={
                    <Checkbox
                      checked={duplicate}
                      onChange={(_, checked) => setDuplicate(checked)}
                      disabled={busy}
                      sx={{
                        color: "#FFD45B",
                        "&.Mui-checked": {
                          color: "#FFD45B",
                        },
                      }}
                    />
                  }
                  label={
                    <Typography sx={{ fontSize: 12 }}>
                      I verified this is a distinct additional production batch
                    </Typography>
                  }
                />
              </Alert>
            )}

            {/* VALIDATION ISSUES */}

            {preview.issues.length > 0 && (
              <Alert
                severity="error"
                sx={{
                  bgcolor: "rgba(255, 75, 105, 0.09)",
                  color: "#FFD5DC",
                  border: "1px solid rgba(255, 95, 120, 0.4)",
                }}
              >
                <Typography sx={{ fontWeight: 800, mb: 0.5 }}>
                  Correct all issues and upload again.
                </Typography>

                {preview.issues.map((issue, index) => (
                  <Typography key={index} component="div" variant="body2">
                    {issue.row ? `Row ${issue.row}: ` : ""}
                    {issue.message}
                  </Typography>
                ))}

                {preview.issueCount > preview.issues.length && (
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    Only the first 200 issues are shown.
                  </Typography>
                )}
              </Alert>
            )}

            <Typography
              sx={{
                color: "#AFC8E8",
                fontSize: 11.5,
              }}
            >
              Showing {preview.entries.length} of {preview.totalEntries} positive
              production entries.
            </Typography>

            {/* PREVIEW TABLE */}

            <TableContainer
              sx={{
                ...scrollContainerSx,
                maxHeight: 390,
              }}
            >
              <Table size="small" stickyHeader sx={{ minWidth: 700 }}>
                <TableHead sx={tableHeadSx}>
                  <TableRow>
                    {[
                      "Date",
                      "Cell",
                      "Punch No.",
                      "Main Kariger",
                      "Work Name",
                      "Quantity",
                      "Target",
                    ].map((heading) => (
                      <TableCell key={heading}>{heading}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>

                <TableBody sx={tableBodySx}>
                  {preview.entries.map((entry) => (
                    <TableRow
                      key={`${entry.productionDate}-${entry.departmentId}-${entry.mainKarigerId}-${entry.workTypeId}`}
                    >
                      <TableCell>{entry.productionDate}</TableCell>
                      <TableCell>{entry.cell}</TableCell>
                      <TableCell>{entry.employeeCode}</TableCell>

                      <TableCell sx={{ fontWeight: 700 }}>
                        {entry.fullName}
                      </TableCell>

                      <TableCell>{entry.workName}</TableCell>

                      <TableCell
                        align="right"
                        sx={{
                          color: "#75D9FF !important",
                          fontWeight: 800,
                        }}
                      >
                        {entry.quantity}
                      </TableCell>

                      <TableCell align="right">{entry.target}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {/* PREVIEW ACTIONS */}

            <Stack
              direction={{ xs: "column-reverse", sm: "row" }}
              spacing={1}
              sx={{
                justifyContent: "flex-end",
              }}
            >
              <Button
                disabled={busy}
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                  setError("");
                  setDuplicate(false);
                }}
                sx={{
                  ...primaryButtonSx,
                  color: "#C7D9F0",
                  border: "1px solid rgba(119, 164, 215, 0.35)",
                }}
              >
                Cancel
              </Button>

              <Button
                variant="contained"
                disabled={
                  busy ||
                  !file ||
                  !preview.totalEntries ||
                  preview.issueCount > 0 ||
                  (preview.duplicateFile && !duplicate)
                }
                onClick={confirmImport}
                startIcon={<CheckCircleRoundedIcon />}
                sx={{
                  ...primaryButtonSx,
                  color: "#062416",
                  background: "linear-gradient(135deg, #6BFA9A, #20C96B)",
                  boxShadow: "0 0 12px rgba(40, 220, 110, 0.2)",
                  "&:hover": {
                    background: "linear-gradient(135deg, #9BFFB9, #35DE7D)",
                  },
                }}
              >
                {confirmMutation.isPending
                  ? "Saving..."
                  : "Confirm Incremental Import"}
              </Button>
            </Stack>
          </Stack>
        </Paper>
      )}

      {/* ------------------------------------------------------------------ */}
      {/*                         RECENT IMPORT HISTORY                      */}
      {/* ------------------------------------------------------------------ */}

      <Paper
        elevation={0}
        sx={{
          ...panelSx,
          p: { xs: 1.5, md: 2 },
        }}
      >
        <Stack spacing={1.5}>
          {/* HISTORY HEADER */}

          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
              flexWrap: "wrap",
            }}
          >
            <Stack
              direction="row"
              spacing={0.75}
              sx={{
                alignItems: "center",
              }}
            >
              <HistoryRoundedIcon
                sx={{
                  color: "#FFD84D",
                  fontSize: 23,
                  filter: "drop-shadow(0 0 5px rgba(255, 190, 40, 0.45))",
                }}
              />

              <Typography
                sx={{
                  fontWeight: 900,
                  fontSize: 16,
                  color: "#FFFFFF",
                }}
              >
                Recent Import History
              </Typography>
            </Stack>

            <Chip
              size="small"
              label={`${history.data?.length ?? 0} batches`}
              sx={{
                color: "#A9D9FF",
                bgcolor: "rgba(25, 137, 255, 0.14)",
                border: "1px solid rgba(51, 165, 255, 0.35)",
                fontSize: 10.5,
                fontWeight: 800,
              }}
            />
          </Stack>

          {/* HISTORY ERROR */}

          {history.isError && (
            <Alert
              severity="error"
              action={
                <Button
                  size="small"
                  onClick={() => void history.refetch()}
                >
                  Retry
                </Button>
              }
            >
              {getErrorMessage(history.error)}
            </Alert>
          )}

          {/* HISTORY LOADING */}

          {history.isPending ? (
            <Box sx={{ py: 3 }}>
              <LinearProgress
                sx={{
                  borderRadius: 5,
                  bgcolor: "#102C54",
                  "& .MuiLinearProgress-bar": {
                    bgcolor: "#35CAFF",
                  },
                }}
              />

              <Typography
                sx={{
                  mt: 1,
                  color: "#AFC8E8",
                  fontSize: 12,
                  textAlign: "center",
                }}
              >
                Loading import history...
              </Typography>
            </Box>
          ) : (
            <>
              {/* HISTORY TABLE */}

              <TableContainer sx={scrollContainerSx}>
                <Table
                  size="small"
                  sx={{
                    minWidth: 620,
                    "& .MuiTableCell-root": {
                      whiteSpace: "nowrap",
                    },
                  }}
                >
                  <TableHead sx={tableHeadSx}>
                    <TableRow>
                      <TableCell sx={{ width: 90 }}>Batch</TableCell>
                      <TableCell>File</TableCell>
                      <TableCell>Imported At</TableCell>
                      <TableCell align="right">Rows</TableCell>
                      <TableCell align="right">Entries</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody sx={tableBodySx}>
                    {(history.data ?? []).map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>
                          <Chip
                            size="small"
                            label={`#${record.id}`}
                            sx={{
                              height: 23,
                              color: "#BFE6FF",
                              bgcolor: "rgba(28, 139, 255, 0.16)",
                              border: "1px solid rgba(64, 168, 255, 0.4)",
                              fontSize: 10.5,
                              fontWeight: 900,
                            }}
                          />
                        </TableCell>

                        <TableCell sx={{ maxWidth: 260 }}>
                          <Tooltip title={record.fileName}>
                            <Typography
                              noWrap
                              sx={{
                                maxWidth: 250,
                                fontSize: 11.5,
                                color: "#E5F2FF",
                              }}
                            >
                              {record.fileName}
                            </Typography>
                          </Tooltip>
                        </TableCell>

                        <TableCell>
                          {new Date(record.importedAt).toLocaleString(
                            "en-IN",
                            { timeZone: "Asia/Kolkata" },
                          )}
                        </TableCell>

                        <TableCell align="right">
                          {record.totalRows.toLocaleString("en-IN")}
                        </TableCell>

                        <TableCell
                          align="right"
                          sx={{
                            color: "#71EBA0 !important",
                            fontWeight: 900,
                          }}
                        >
                          {record.totalEntries.toLocaleString("en-IN")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* EMPTY HISTORY */}

              {!history.data?.length && !history.isError && (
                <Box
                  sx={{
                    py: 4,
                    display: "grid",
                    placeItems: "center",
                    gap: 1,
                  }}
                >
                  <ErrorOutlineRoundedIcon
                    sx={{
                      color: "#6E9CCB",
                      fontSize: 30,
                    }}
                  />

                  <Typography
                    sx={{
                      color: "#AFC8E8",
                      fontSize: 12.5,
                    }}
                  >
                    No production batches have been imported yet.
                  </Typography>
                </Box>
              )}
            </>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
