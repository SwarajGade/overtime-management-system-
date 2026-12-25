import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Stack,
  Alert,
} from "@mui/material";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { overtimeCalculationApi } from "../api/overtimeCalculationApi";
import { errorMessage } from "../utils/overtimeCalculationUtils";
export default function OvertimeCalculationBackfillDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [fromDate, setFrom] = useState("");
  const [toDate, setTo] = useState("");
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: overtimeCalculationApi.backfill,
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["overtime-calculation"] }),
  });
  const valid =
    !!fromDate &&
    !!toDate &&
    fromDate <= toDate &&
    (Date.parse(toDate) - Date.parse(fromDate)) / 86400000 <= 365;
  return (
    <Dialog
      open={open}
      onClose={m.isPending ? undefined : onClose}
      fullWidth
      maxWidth="xs"
    >
      <DialogTitle>Historical backfill</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            type="date"
            label="From"
            slotProps={{ inputLabel: { shrink: true } }}
            value={fromDate}
            onChange={(e) => {
              setFrom(e.target.value);
              m.reset();
            }}
            disabled={m.isPending}
          />
          <TextField
            type="date"
            label="To"
            slotProps={{ inputLabel: { shrink: true } }}
            value={toDate}
            onChange={(e) => {
              setTo(e.target.value);
              m.reset();
            }}
            disabled={m.isPending}
          />
          {m.isError && <Alert severity="error">{errorMessage(m.error)}</Alert>}
          {m.data && (
            <Alert severity="success">
              Queued {m.data.queuedJobs}; existing {m.data.existingJobs}.
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          disabled={m.isPending}
          onClick={() => {
            m.reset();
            onClose();
          }}
        >
          Close
        </Button>
        <Button
          disabled={!valid || m.isPending || m.isSuccess}
          onClick={() => m.mutate({ fromDate, toDate })}
        >
          Queue jobs
        </Button>
      </DialogActions>
    </Dialog>
  );
}
