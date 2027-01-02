import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import KeyboardRoundedIcon from "@mui/icons-material/KeyboardRounded";
import ProductionQuantityLimitsRoundedIcon from "@mui/icons-material/ProductionQuantityLimitsRounded";
import { useMutation, useQuery } from "@tanstack/react-query";

import { getErrorMessage } from "../../../../utils/errorUtils";
import { dailyProductivityApi } from "../../api/dailyProductivityApi";
import { useCells } from "../../hooks/useCells";
import { useProductivityWorkTypes } from "../../hooks/useProductivityWorkTypes";
import { prepareManualWorkbook } from "../api/manualProductionApi";
import type { ManualProductionRequest } from "../types/manualProduction.types";

interface Props {
  onClose: () => void;
  onWorkbookReady: (file: File) => void;
}

/* -------------------------------------------------------------------------- */
/*                                   STYLES                                   */
/* -------------------------------------------------------------------------- */

const dialogPanelSx = {
  background:
    "linear-gradient(145deg, #0B2857 0%, #071B40 55%, #04132F 100%)",
  color: "#F5F8FF",
  border: "1px solid rgba(53, 174, 255, 0.85)",
  borderRadius: "16px",
  boxShadow:
    "0 0 32px rgba(0, 125, 255, 0.24), 0 18px 55px rgba(0, 0, 0, 0.45), inset 0 0 24px rgba(25, 115, 255, 0.07)",
};

const fieldSx = {
  "& .MuiInputLabel-root": {
    color: "#AFC8E8",
  },
  "& .MuiInputLabel-root.Mui-focused": {
    color: "#62C5FF",
  },
  "& .MuiOutlinedInput-root": {
    color: "#F5F8FF",
    bgcolor: "rgba(3, 17, 43, 0.72)",
    borderRadius: "9px",
    "& fieldset": {
      borderColor: "rgba(89, 159, 225, 0.55)",
    },
    "&:hover fieldset": {
      borderColor: "#3BAEFF",
    },
    "&.Mui-focused fieldset": {
      borderColor: "#35CAFF",
      borderWidth: 1.5,
    },
  },
  "& .MuiSvgIcon-root": {
    color: "#AFC8E8",
  },
};

const headerCellSx = {
  background: "linear-gradient(180deg, #1760A5 0%, #0B2857 100%)",
  color: "#FFFFFF",
  fontWeight: 900,
  fontSize: 11.5,
  borderBottom: "1px solid rgba(65, 180, 255, 0.75)",
  whiteSpace: "nowrap",
  py: 1.15,
};

const tableContainerSx = {
  maxHeight: 430,
  borderRadius: "10px",
  border: "1px solid rgba(65, 160, 255, 0.35)",
  overflow: "auto",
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
/*                              DATE HELPER                                  */
/* -------------------------------------------------------------------------- */

function todayIso(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

/* -------------------------------------------------------------------------- */
/*                            MANUAL ENTRY DIALOG                            */
/* -------------------------------------------------------------------------- */

export default function ManualProductionDialog({
  onClose,
  onWorkbookReady,
}: Props) {
  const today = todayIso();

  const [date, setDate] = useState(today);
  const [cellId, setCellId] = useState<number | null>(null);
  const [amounts, setAmounts] = useState<
    Record<string, Record<string, string>>
  >({});
  const [error, setError] = useState("");

  const cells = useCells();
  const types = useProductivityWorkTypes(true);

  const selectedCell =
    (cells.data ?? []).find((cell) => cell.id === cellId) ?? null;

  /* ------------------------------- WORKERS -------------------------------- */

  const workers = useQuery({
    queryKey: [
      "daily-productivity",
      "manual-main-karigers",
      selectedCell?.id,
    ],
    enabled: selectedCell !== null,
    queryFn: ({ signal }) => {
      if (!selectedCell) {
        throw new Error("Select a cell");
      }

      return dailyProductivityApi.getMainKarigers(selectedCell.id, signal);
    },
  });

  const activeTypes = (types.data ?? []).filter((type) => type.active);

  const activeWorkers = (workers.data ?? []).filter(
    (worker) => worker.active && worker.mainKariger,
  );

  /* ---------------------------- PREPARE WORKBOOK --------------------------- */

  const mutation = useMutation({
    mutationFn: prepareManualWorkbook,

    onSuccess: onWorkbookReady,

    onError: async (e) => {
      // Axios may receive a JSON error body as a Blob for this endpoint.
      const data = (e as { response?: { data?: unknown } })?.response?.data;

      if (data instanceof Blob) {
        try {
          const detail: { message?: string } = JSON.parse(await data.text());

          if (detail.message) {
            setError(detail.message);
            return;
          }
        } catch {
          // Fall back to the standard error message.
        }
      }

      setError(getErrorMessage(e));
    },
  });

  const busy = mutation.isPending;

  const hasInput = Object.values(amounts).some((row) =>
    Object.values(row).some((value) => value.trim() !== ""),
  );

  /* ------------------------------ INPUT CHANGE ----------------------------- */

  function change(
    employeeId: number,
    workTypeId: number,
    value: string,
  ) {
    setAmounts((previous) => ({
      ...previous,
      [employeeId]: {
        ...previous[employeeId],
        [workTypeId]: value,
      },
    }));

    setError("");
  }

  /* ------------------------------ CELL CHANGE ------------------------------ */

  function handleCellChange(
    value: (typeof cells.data extends (infer T)[] | undefined ? T : never) | null,
  ) {
    if (
      hasInput &&
      !window.confirm(
        "Changing the cell discards the unsaved quantities. Continue?",
      )
    ) {
      return;
    }

    setCellId(value?.id ?? null);
    setAmounts({});
    setError("");
  }

  /* ------------------------------ VALIDATION ------------------------------- */

  function prepare() {
    setError("");

    if (!selectedCell || !date || date > today) {
      setError("Select an active cell and a valid production date.");
      return;
    }

    const rows: ManualProductionRequest["rows"] = [];

    for (const worker of activeWorkers) {
      const quantities: Record<string, string> = {};

      for (const type of activeTypes) {
        const raw = (amounts[worker.id]?.[type.id] ?? "").trim();

        if (!raw) continue;

        if (!/^\d{1,12}(\.\d{1,3})?$/.test(raw)) {
          setError(
            `${worker.fullName} / ${type.name}: enter a nonnegative number with up to 3 decimals.`,
          );
          return;
        }

        if (Number(raw) > 0) {
          quantities[String(type.id)] = raw;
        }
      }

      if (Object.keys(quantities).length) {
        rows.push({
          mainKarigerId: worker.id,
          quantities,
        });
      }
    }

    if (!rows.length) {
      setError("Enter at least one positive production quantity.");
      return;
    }

    if (rows.length > 500) {
      setError("Maximum 500 Main Karigers per manual batch.");
      return;
    }

    mutation.mutate({
      departmentId: selectedCell.id,
      productionDate: date,
      rows,
    });
  }

  /* ------------------------------------------------------------------------ */
  /*                                  RENDER                                  */
  /* ------------------------------------------------------------------------ */

  return (

    <Dialog
      open
      onClose={busy ? undefined : onClose}
      fullWidth
      maxWidth={false}
      scroll="paper"
      sx={{
        "& .MuiDialog-container": {
          ml: {
            xs: 0,
            md: "214px",
          },
          width: {
            xs: "100%",
            md: "calc(100% - 214px)",
          },
          boxSizing: "border-box",
        },
      }}
      slotProps={{
        paper: {
          sx: {
            ...dialogPanelSx,
            width: "calc(100% - 32px)",
            maxWidth: "1050px",
            maxHeight: {
              xs: "94vh",
              md: "88vh",
            },
            m: {
              xs: 1,
              md: 2,
            },
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          },
        },
      }}
    >

      {/* ------------------------------------------------------------------ */}
      {/*                               HEADER                               */}
      {/* ------------------------------------------------------------------ */}

      <DialogTitle
        sx={{
          px: { xs: 1.75, md: 2.5 },
          py: 1.75,
          borderBottom: "1px solid rgba(65, 160, 255, 0.3)",
          background: "linear-gradient(90deg, rgba(16, 55, 105, 0.65), rgba(5, 25, 60, 0.4))",
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          <Stack
            direction="row"
            spacing={1.25}
            sx={{
              alignItems: "center",
              minWidth: 0,
            }}
          >
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: "11px",
                display: "grid",
                placeItems: "center",
                color: "#FFD84D",
                bgcolor: "rgba(255, 216, 77, 0.14)",
                border: "1px solid rgba(255, 216, 77, 0.42)",
                boxShadow: "0 0 13px rgba(255, 200, 50, 0.12)",
                flexShrink: 0,
              }}
            >
              <KeyboardRoundedIcon />
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: { xs: 15, sm: 17 },
                  fontWeight: 900,
                  color: "#FFFFFF",
                }}
              >
                Manual Production Entry
              </Typography>

              <Typography
                sx={{
                  fontSize: 11,
                  color: "#AFC8E8",
                  mt: 0.25,
                }}
              >
                Enter newly completed production quantities
              </Typography>
            </Box>
          </Stack>

          <Button
            onClick={onClose}
            disabled={busy}
            size="small"
            aria-label="Close manual production dialog"
            sx={{
              minWidth: 36,
              width: 36,
              height: 36,
              color: "#C5DFFF",
              borderRadius: "50%",
              flexShrink: 0,
              "&:hover": {
                color: "#FFFFFF",
                bgcolor: "rgba(255, 255, 255, 0.1)",
              },
            }}
          >
            <CloseRoundedIcon fontSize="small" />
          </Button>
        </Stack>
      </DialogTitle>

      {/* ------------------------------------------------------------------ */}
      {/*                              CONTENT                               */}
      {/* ------------------------------------------------------------------ */}

      <DialogContent
        sx={{
          px: { xs: 1.5, md: 2.5 },
          py: 2,
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          "&::-webkit-scrollbar": {
            width: 6,
          },
          "&::-webkit-scrollbar-thumb": {
            bgcolor: "#319FEF",
            borderRadius: 5,
          },
        }}
      >
        <Stack spacing={1.75}>
          {/* INFORMATION */}

          <Alert
            severity="info"
            sx={{
              bgcolor: "rgba(24, 137, 235, 0.14)",
              color: "#D8EDFF",
              border: "1px solid rgba(65, 160, 255, 0.4)",
              borderRadius: "10px",
              "& .MuiAlert-icon": {
                color: "#55BFFF",
              },
              "& .MuiAlert-message": {
                fontSize: 12,
                lineHeight: 1.6,
              },
            }}
          >
            Enter only newly completed work. Blank and zero quantities will be
            ignored. Nothing is saved until you confirm the preview.
          </Alert>

          {/* VALIDATION ERROR */}

          {error && (
            <Alert
              severity="error"
              onClose={() => setError("")}
              sx={{
                bgcolor: "rgba(255, 75, 105, 0.1)",
                color: "#FFD5DC",
                border: "1px solid rgba(255, 95, 120, 0.4)",
                borderRadius: "10px",
              }}
            >
              {error}
            </Alert>
          )}

          {/* API ERROR */}

          {(cells.isError || types.isError || workers.isError) && (
            <Alert
              severity="error"
              action={
                <Button
                  size="small"
                  color="inherit"
                  onClick={() => {
                    if (cells.isError) void cells.refetch();
                    if (types.isError) void types.refetch();
                    if (workers.isError && selectedCell) {
                      void workers.refetch();
                    }
                  }}
                >
                  Retry
                </Button>
              }
            >
              {getErrorMessage(
                cells.error ?? types.error ?? workers.error,
              )}
            </Alert>
          )}

          {/* ---------------------------------------------------------------- */}
          {/*                        PRODUCTION DETAILS                        */}
          {/* ---------------------------------------------------------------- */}

          <Paper
            elevation={0}
            sx={{
              p: { xs: 1.5, md: 1.75 },
              borderRadius: "12px",
              bgcolor: "rgba(10, 39, 79, 0.78)",
              border: "1px solid rgba(65, 160, 255, 0.4)",
              boxShadow: "inset 0 0 18px rgba(30, 120, 255, 0.05)",
            }}
          >
            <Stack
              direction="row"
              spacing={0.75}
              sx={{
                alignItems: "center",
                mb: 1.5,
              }}
            >
              <CalendarMonthRoundedIcon
                sx={{
                  color: "#FFD84D",
                  fontSize: 19,
                }}
              />

              <Typography
                sx={{
                  color: "#FFD84D",
                  fontSize: 12,
                  fontWeight: 900,
                  letterSpacing: ".2px",
                }}
              >
                PRODUCTION DETAILS
              </Typography>
            </Stack>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{
                alignItems: "stretch",
              }}
            >
              {/* CELL SELECTION */}

              <Autocomplete
                options={cells.data ?? []}
                value={selectedCell}
                loading={cells.isPending}
                disabled={busy}
                getOptionLabel={(cell) => cell.name}
                isOptionEqualToValue={(option, value) =>
                  option.id === value.id
                }
                onChange={(_, value) => handleCellChange(value)}
                sx={{
                  ...fieldSx,
                  flex: 1,
                  minWidth: 0,
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Cell"
                    placeholder="Choose a cell"
                  />
                )}
              />

              {/* PRODUCTION DATE */}

              <TextField
                label="Production Date"
                type="date"
                value={date}
                disabled={busy}
                onChange={(event) => {
                  setDate(event.target.value);
                  setError("");
                }}
                slotProps={{
                  inputLabel: {
                    shrink: true,
                  },
                  htmlInput: {
                    max: today,
                    onClick: (event: ReactMouseEvent<HTMLInputElement>) => {
                      const input = event.currentTarget;

                      if (!input.disabled) {
                        try {
                          input.showPicker();
                        } catch {
                          // Ignore if the browser picker is already open.
                        }
                      }
                    },
                  },
                }}
                sx={{
                  ...fieldSx,
                  width: {
                    xs: "100%",
                    sm: 220,
                  },
                  flexShrink: 0,

                  "& input": {
                    cursor: busy ? "not-allowed" : "pointer",
                    color: "#F4F8FF",
                    fontWeight: 700,
                    fontSize: 14,
                  },

                  "& input::-webkit-calendar-picker-indicator": {
                    cursor: "pointer",
                    filter:
                      "invert(85%) sepia(75%) saturate(600%) hue-rotate(355deg) brightness(110%)",
                    opacity: 1,
                    width: 18,
                    height: 18,
                  },
                }}
              />
            </Stack>
          </Paper>

          {/* ---------------------------------------------------------------- */}
          {/*                        WORK TYPE WARNINGS                       */}
          {/* ---------------------------------------------------------------- */}

          {!types.isPending && !types.isError && !activeTypes.length && (
            <Alert
              severity="warning"
              sx={{
                borderRadius: "10px",
              }}
            >
              Configure active work names first.
            </Alert>
          )}

          {/* ---------------------------------------------------------------- */}
          {/*                         WORKER LOADING                           */}
          {/* ---------------------------------------------------------------- */}

          {selectedCell && workers.isPending && (
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: "center",
                color: "#AFC8E8",
                py: 2,
              }}
            >
              <CircularProgress
                size={19}
                sx={{
                  color: "#35CAFF",
                }}
              />

              <Typography sx={{ fontSize: 12 }}>
                Loading Main Karigers...
              </Typography>
            </Stack>
          )}

          {/* ---------------------------------------------------------------- */}
          {/*                        EMPTY WORKER STATE                        */}
          {/* ---------------------------------------------------------------- */}

          {selectedCell &&
            !workers.isPending &&
            !workers.isError &&
            !activeWorkers.length && (
              <Alert
                severity="warning"
                sx={{
                  borderRadius: "10px",
                }}
              >
                No active Main Karigers found in this cell.
              </Alert>
            )}

          {/* ---------------------------------------------------------------- */}
          {/*                       QUANTITY ENTRY TABLE                       */}
          {/* ---------------------------------------------------------------- */}

          {selectedCell &&
            activeWorkers.length > 0 &&
            activeTypes.length > 0 && (
              <Paper
                elevation={0}
                sx={{
                  minWidth: 0,
                  p: { xs: 1.25, md: 1.5 },
                  borderRadius: "12px",
                  bgcolor: "rgba(5, 23, 52, 0.72)",
                  border: "1px solid rgba(65, 160, 255, 0.4)",
                }}
              >
                {/* TABLE HEADER */}

                <Stack
                  direction="row"
                  sx={{
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1,
                    mb: 1.25,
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
                    <ProductionQuantityLimitsRoundedIcon
                      sx={{
                        color: "#35CAFF",
                        fontSize: 19,
                      }}
                    />

                    <Typography
                      sx={{
                        color: "#FFFFFF",
                        fontWeight: 900,
                        fontSize: 13,
                      }}
                    >
                      Production Quantities
                    </Typography>
                  </Stack>

                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.6,
                      px: 1,
                      py: 0.5,
                      borderRadius: "20px",
                      bgcolor: "rgba(35, 160, 255, 0.12)",
                      border: "1px solid rgba(65, 160, 255, 0.3)",
                    }}
                  >
                    <GroupsRoundedIcon
                      sx={{
                        color: "#62C5FF",
                        fontSize: 15,
                      }}
                    />

                    <Typography
                      sx={{
                        color: "#A9D9FF",
                        fontSize: 10.5,
                        fontWeight: 800,
                      }}
                    >
                      {activeWorkers.length} active Main Karigers
                    </Typography>
                  </Box>
                </Stack>

                {/* ENTRY TABLE */}

                <TableContainer sx={tableContainerSx}>
                  <Table
                    size="small"
                    stickyHeader
                    sx={{
                      minWidth: 560,
                      "& .MuiTableCell-root": {
                        whiteSpace: "nowrap",
                      },
                    }}
                  >
                    <TableHead>
                      <TableRow>
                        <TableCell sx={headerCellSx}>
                          Punch No.
                        </TableCell>

                        <TableCell
                          sx={{
                            ...headerCellSx,
                            minWidth: 180,
                          }}
                        >
                          Main Kariger
                        </TableCell>

                        {activeTypes.map((type) => (
                          <TableCell
                            key={type.id}
                            sx={{
                              ...headerCellSx,
                              minWidth: 125,
                            }}
                            align="center"
                          >
                            {type.name}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>

                    <TableBody>
                      {activeWorkers.map((worker, index) => (
                        <TableRow
                          key={worker.id}
                          sx={{
                            bgcolor:
                              index % 2 === 0
                                ? "rgba(23, 67, 119, 0.24)"
                                : "rgba(4, 22, 49, 0.3)",
                            transition: "background-color .15s ease",
                            "&:hover": {
                              bgcolor: "rgba(35, 145, 255, 0.14)",
                            },
                            "& .MuiTableCell-root": {
                              borderColor: "rgba(87, 151, 220, 0.2)",
                              color: "#EAF4FF",
                              py: 0.85,
                            },
                          }}
                        >
                          <TableCell
                            sx={{
                              fontSize: 11.5,
                              color: "#AFC8E8 !important",
                              fontWeight: 700,
                            }}
                          >
                            {worker.employeeCode}
                          </TableCell>

                          <TableCell>
                            <Typography
                              sx={{
                                fontSize: 12,
                                fontWeight: 700,
                                color: "#F5F8FF",
                              }}
                            >
                              {worker.fullName}
                            </Typography>
                          </TableCell>

                          {activeTypes.map((type) => (
                            <TableCell
                              key={type.id}
                              align="center"
                            >
                              <TextField
                                size="small"
                                placeholder="0"
                                value={
                                  amounts[worker.id]?.[type.id] ?? ""
                                }
                                disabled={busy}
                                onChange={(event) =>
                                  change(
                                    worker.id,
                                    type.id,
                                    event.target.value,
                                  )
                                }
                                slotProps={{
                                  htmlInput: {
                                    inputMode: "decimal",
                                    "aria-label": `${worker.fullName} ${type.name}`,
                                  },
                                }}
                                sx={{
                                  width: 105,
                                  "& .MuiOutlinedInput-root": {
                                    height: 35,
                                    color: "#FFFFFF",
                                    bgcolor: "rgba(3, 17, 43, 0.85)",
                                    borderRadius: "7px",
                                    fontSize: 12,
                                    "& fieldset": {
                                      borderColor: "rgba(71, 157, 229, 0.48)",
                                    },
                                    "&:hover fieldset": {
                                      borderColor: "#35CAFF",
                                    },
                                    "&.Mui-focused fieldset": {
                                      borderColor: "#35CAFF",
                                      borderWidth: 1.5,
                                    },
                                  },
                                  "& input": {
                                    textAlign: "center",
                                    py: 0.75,
                                  },
                                  "& input::placeholder": {
                                    color: "#7191B5",
                                    opacity: 1,
                                  },
                                }}
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>

                <Typography
                  sx={{
                    mt: 1,
                    color: "#829FC2",
                    fontSize: 10.5,
                  }}
                >
                  Leave a quantity blank if no work was completed. Zero
                  quantities are ignored.
                </Typography>
              </Paper>
            )}
        </Stack>
      </DialogContent>

      {/* ------------------------------------------------------------------ */}
      {/*                              FOOTER                                */}
      {/* ------------------------------------------------------------------ */}

      <DialogActions
        sx={{
          px: { xs: 1.5, md: 2.5 },
          py: 1.5,
          gap: 1,
          borderTop: "1px solid rgba(65, 160, 255, 0.3)",
          background: "rgba(4, 17, 42, 0.65)",
          flexWrap: "wrap",
        }}
      >
        <Button
          disabled={busy}
          onClick={onClose}
          sx={{
            minHeight: 40,
            px: 2,
            color: "#C5DFFF",
            border: "1px solid rgba(119, 164, 215, 0.4)",
            borderRadius: "9px",
            textTransform: "none",
            fontWeight: 700,
            "&:hover": {
              borderColor: "#62C5FF",
              bgcolor: "rgba(35, 145, 255, 0.1)",
            },
          }}
        >
          Cancel
        </Button>

        <Button
          variant="contained"
          disabled={
            busy ||
            !selectedCell ||
            !date ||
            date > today ||
            !activeTypes.length ||
            workers.isPending ||
            workers.isError ||
            cells.isError ||
            types.isError ||
            !hasInput
          }
          onClick={prepare}
          startIcon={
            busy ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <KeyboardRoundedIcon />
            )
          }
          sx={{
            minHeight: 40,
            px: 2.25,
            color: "#241700",
            background: "linear-gradient(135deg, #FFE88A, #E9A91C)",
            borderRadius: "9px",
            fontWeight: 900,
            fontSize: 12,
            textTransform: "none",
            boxShadow: "0 0 14px rgba(255, 190, 40, 0.25)",
            "&:hover": {
              background: "linear-gradient(135deg, #FFF0B2, #FFC43D)",
              boxShadow: "0 0 18px rgba(255, 190, 40, 0.35)",
            },
            "&.Mui-disabled": {
              color: "rgba(255, 255, 255, 0.4)",
              background: "rgba(255, 255, 255, 0.12)",
            },
          }}
        >
          {busy ? "Preparing..." : "Preview Manual Production"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
