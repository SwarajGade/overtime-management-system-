import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Alert,
  Stack,
  Typography,
} from "@mui/material";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { overtimeCalculationApi } from "../api/overtimeCalculationApi";

import type { OvertimeCalculationResponse } from "../types/overtimeCalculation.types";

import { errorMessage } from "../utils/overtimeCalculationUtils";

interface Props {
  row: OvertimeCalculationResponse | null;
  onClose: () => void;
}

export default function OvertimeRecalculationDialog({ row, onClose }: Props) {
  const queryClient = useQueryClient();

  // Queue employee overtime recalculation.
  const mutation = useMutation({
    mutationFn: overtimeCalculationApi.recalculate,

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["overtime-calculation"],
      }),
  });

  // Reset mutation state whenever the dialog closes.
  function handleClose() {
    if (mutation.isPending) {
      return;
    }

    mutation.reset();
    onClose();
  }

  // Submit recalculation for the selected employee and date.
  function handleConfirm() {
    if (
      !row ||
      row.status === "LOCKED" ||
      mutation.isPending ||
      mutation.isSuccess
    ) {
      return;
    }

    mutation.mutate({
      employeeId: row.employeeId,
      workDate: row.workDate,
    });
  }

  return (
    <Dialog open={row !== null} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle>Recalculate Overtime</DialogTitle>

      <DialogContent>
        <Stack spacing={2}>
          <Typography>Employee: {row?.employeeName}</Typography>

          <Typography>Employee Code: {row?.employeeCode}</Typography>

          <Typography>Work Date: {row?.workDate}</Typography>

          <Alert severity="info">
            Overtime will be recalculated in the background using the available
            attendance records.
          </Alert>

          {mutation.isError && (
            <Alert severity="error">{errorMessage(mutation.error)}</Alert>
          )}

          {mutation.isSuccess && (
            <Alert severity="success">Recalculation queued successfully.</Alert>
          )}
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button disabled={mutation.isPending} onClick={handleClose}>
          Close
        </Button>

        <Button
          variant="contained"
          disabled={
            !row ||
            row.status === "LOCKED" ||
            mutation.isPending ||
            mutation.isSuccess
          }
          onClick={handleConfirm}
        >
          {mutation.isPending ? "Queuing..." : "Confirm"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
