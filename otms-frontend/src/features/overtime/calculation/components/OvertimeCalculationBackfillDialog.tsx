
import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { overtimeCalculationApi } from
  "../api/overtimeCalculationApi";

import { errorMessage } from
  "../utils/overtimeCalculationUtils";

// =========================================================
// COMPONENT PROPS
// =========================================================

interface Props {
  open: boolean;
  onClose: () => void;
}

// =========================================================
// CONSTANTS
// =========================================================

const MAX_RANGE_DAYS = 365;
const MILLISECONDS_PER_DAY = 86_400_000;

// =========================================================
// HISTORICAL BACKFILL DIALOG
// =========================================================

export default function OvertimeCalculationBackfillDialog({
  open,
  onClose,
}: Props) {

  const [fromDate, setFrom] = useState("");
  const [toDate, setTo] = useState("");

  const queryClient = useQueryClient();

  // =======================================================
  // BACKFILL MUTATION
  // =======================================================

  const mutation = useMutation({
    mutationFn: overtimeCalculationApi.backfill,

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["overtime-calculation"],
      }),
  });

  // =======================================================
  // DATE RANGE VALIDATION
  // =======================================================

  const hasDates = Boolean(fromDate && toDate);

  const dateDifference =
    (Date.parse(toDate) - Date.parse(fromDate)) /
    MILLISECONDS_PER_DAY;

  const invalidDateOrder =
    hasDates && fromDate > toDate;

  const rangeExceeded =
    hasDates && dateDifference > MAX_RANGE_DAYS;

  const valid =
    hasDates &&
    Number.isFinite(dateDifference) &&
    !invalidDateOrder &&
    !rangeExceeded;

  // =======================================================
  // EVENT HANDLERS
  // =======================================================

  const handleClose = () => {
    if (mutation.isPending) {
      return;
    }

    setFrom("");
    setTo("");
    mutation.reset();

    onClose();
  };

  const handleSubmit = () => {
    if (
      !valid ||
      mutation.isPending ||
      mutation.isSuccess
    ) {
      return;
    }

    mutation.mutate({
      fromDate,
      toDate,
    });
  };

  // =======================================================
  // DIALOG
  // =======================================================

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="xs"
    >
      <DialogTitle>
        Historical backfill
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            Queue overtime calculation jobs for the
            selected date range.
          </Typography>

          {/* DATE RANGE */}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns:
                "repeat(2, minmax(0, 1fr))",
              gap: 2,
            }}
          >
            <TextField
              type="date"
              label="From date"
              size="small"
              fullWidth
              value={fromDate}
              disabled={mutation.isPending}
              slotProps={{
                inputLabel: { shrink: true },
              }}
              onChange={(event) => {
                setFrom(event.target.value);
                mutation.reset();
              }}
            />

            <TextField
              type="date"
              label="To date"
              size="small"
              fullWidth
              value={toDate}
              disabled={mutation.isPending}
              error={invalidDateOrder || rangeExceeded}
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: {
                  min: fromDate || undefined,
                },
              }}
              onChange={(event) => {
                setTo(event.target.value);
                mutation.reset();
              }}
            />
          </Box>

          {/* VALIDATION MESSAGE */}

          {invalidDateOrder && (
            <Alert severity="warning">
              To date must be on or after From date.
            </Alert>
          )}

          {rangeExceeded && (
            <Alert severity="warning">
              The difference between dates cannot
              exceed 365 days.
            </Alert>
          )}

          {/* BACKGROUND PROCESSING INFORMATION */}

          <Typography
            variant="body2"
            color="text.secondary"
          >
            Jobs are processed in the background.
            You can monitor their progress under
            the Background Jobs tab.
          </Typography>

          {/* API ERROR */}

          {mutation.isError && (
            <Alert severity="error">
              {errorMessage(mutation.error)}
            </Alert>
          )}

          {/* API SUCCESS */}

          {mutation.data && (
            <Alert severity="success">
              Queued {mutation.data.queuedJobs} jobs;
              existing {mutation.data.existingJobs}.
            </Alert>
          )}

        </Stack>
      </DialogContent>

      {/* DIALOG ACTIONS */}

      <DialogActions>
        <Button
          disabled={mutation.isPending}
          onClick={handleClose}
        >
          {mutation.isSuccess ? "Close" : "Cancel"}
        </Button>

        <Button
          variant="contained"
          disabled={
            !valid ||
            mutation.isPending ||
            mutation.isSuccess
          }
          onClick={handleSubmit}
          startIcon={
            mutation.isPending ? (
              <CircularProgress
                size={18}
                color="inherit"
              />
            ) : undefined
          }
        >
          {mutation.isPending
            ? "Queuing jobs..."
            : "Queue jobs"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
