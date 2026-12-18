import { useState } from "react";

import { useQuery } from "@tanstack/react-query";

import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import QrCodeScannerOutlinedIcon from
  "@mui/icons-material/QrCodeScannerOutlined";

import QrCameraScanner from
  "../../../components/common/scanner/QrCameraScanner";

import { getErrorMessage } from
  "../../../utils/errorUtils";

import { useAccess } from
  "../../auth/hooks/useAccess";

import {
  flowApi,
  type GateScanAction,
} from "../flowApi";

import { useOutpassGateScanner } from
  "../hooks/useOutpassGateScanner";

import GateScanResult from "./GateScanResult";

export default function OutpassGateScanner() {

  const access = useAccess();

  const canAccess =
    access.data?.permissions.includes(
      "OUTPASS_GATE",
    ) ?? false;

  const [action, setAction] =
    useState<GateScanAction>("OUT");

  const [checkpointId, setCheckpointId] =
    useState("");

  const [stampVerified, setStampVerified] =
    useState(false);

  const [cameraOpen, setCameraOpen] =
    useState(false);

  const [cameraError, setCameraError] =
    useState("");

  const [manualValue, setManualValue] =
    useState("");

  const {
    scan,
    result,
    error,
    isPending,
    reset,
  } = useOutpassGateScanner();

  const checkpoints = useQuery({
    queryKey: ["outpass", "checkpoints"],
    queryFn: flowApi.checkpoints,
    enabled: canAccess,
  });

  const availableGates =
    (checkpoints.data ?? []).filter(cp =>
      cp.active &&
      [
        "ENTRY_EXIT_GATE",
        "INTERNAL_GATE",
      ].includes(cp.checkpointType),
    );

  const selectedCheckpoint =
    availableGates.find(
      cp => cp.id === Number(checkpointId),
    );

  const isOut = action === "OUT";

  const canScan =
    canAccess &&
    !!selectedCheckpoint &&
    !isPending &&
    (!isOut || stampVerified);

  function changeAction(
    nextAction: GateScanAction,
  ) {

    setAction(nextAction);
    setStampVerified(false);
    setCameraOpen(false);
    setCameraError("");
    setManualValue("");

    reset();
  }

  async function handleScan(value: string) {

    if (!canScan) {
      return;
    }

    const passNumber =
      value.trim().toUpperCase();

    setCameraOpen(false);
    setCameraError("");
    setManualValue("");
    setStampVerified(false);

    reset();

    if (!/^[A-F0-9]{32}$/.test(passNumber)) {

      setCameraError(
        "Invalid outpass QR code",
      );

      return;
    }

    await scan({
      passNumber,
      action,
      checkpointId: Number(checkpointId),
      stampVerified:
        isOut && stampVerified,
    });
  }

  function startCamera() {

    if (!canScan) {
      return;
    }

    setCameraError("");

    reset();

    setCameraOpen(true);
  }

  function handleCameraError(message: string) {

    setCameraOpen(false);
    setCameraError(message);
  }

  if (access.isLoading) {

    return <CircularProgress />;
  }

  if (access.isError) {

    return (
      <Alert severity="error">
        {getErrorMessage(access.error)}
      </Alert>
    );
  }

  if (!canAccess) {

    return (
      <Alert severity="error">
        You do not have permission to record
        gate movements.
      </Alert>
    );
  }

  return (
    <Stack spacing={3}>

      <Typography
        variant="h4"
        sx={{ fontWeight: 700 }}
      >
        Gate Entry / Exit
      </Typography>

      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2, sm: 3 },
          maxWidth: 760,
          width: "100%",
          boxSizing: "border-box",
          mx: "auto",
        }}
      >

        <Stack spacing={3}>

          <TextField
            select
            fullWidth
            label="Gate checkpoint"
            value={checkpointId}
            disabled={
              cameraOpen ||
              isPending ||
              checkpoints.isLoading
            }
            onChange={event => {

              setCheckpointId(event.target.value);
              setStampVerified(false);
              setCameraError("");

              reset();
            }}
          >

            {availableGates.map(gate => (

              <MenuItem
                key={gate.id}
                value={String(gate.id)}
              >
                {gate.name}
              </MenuItem>

            ))}

          </TextField>

          {checkpoints.isError && (

            <Alert severity="error">
              {getErrorMessage(checkpoints.error)}
            </Alert>

          )}

          {checkpoints.isSuccess &&
            availableGates.length === 0 && (

            <Alert severity="warning">
              No active entry/exit gates are configured.
            </Alert>

          )}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 2,
            }}
          >

            <Button
              size="large"
              color="error"
              variant={
                isOut ? "contained" : "outlined"
              }
              disabled={cameraOpen || isPending}
              onClick={() => changeAction("OUT")}
            >
              OUT — Exit
            </Button>

            <Button
              size="large"
              color="success"
              variant={
                !isOut ? "contained" : "outlined"
              }
              disabled={cameraOpen || isPending}
              onClick={() => changeAction("IN")}
            >
              IN — Entry
            </Button>

          </Box>

          {isOut && (

            <FormControlLabel
              disabled={cameraOpen || isPending}
              control={
                <Checkbox
                  checked={stampVerified}
                  onChange={(_, checked) =>
                    setStampVerified(checked)
                  }
                />
              }
              label="Physical stamp verified"
            />

          )}

          <QrCameraScanner
            enabled={cameraOpen}
            onScan={value => void handleScan(value)}
            onError={handleCameraError}
          />

          {!cameraOpen ? (

            <Button
              fullWidth
              size="large"
              variant="contained"
              color={isOut ? "error" : "success"}
              startIcon={
                <QrCodeScannerOutlinedIcon />
              }
              disabled={!canScan}
              onClick={startCamera}
            >
              {isOut
                ? "Scan Exit QR"
                : "Scan Entry QR"}
            </Button>

          ) : (

            <Button
              fullWidth
              variant="outlined"
              onClick={() => setCameraOpen(false)}
            >
              Stop Camera
            </Button>

          )}

          {isPending && (

            <Stack
              spacing={1}
              sx={{
                alignItems: "center",
              }}
            >

              <CircularProgress size={30} />

              <Typography>
                Recording gate movement...
              </Typography>

            </Stack>

          )}

          {cameraError && (

            <Alert
              severity="error"
              onClose={() => setCameraError("")}
            >
              {cameraError}
            </Alert>

          )}

          {!!error && (

            <Alert severity="error">
              {getErrorMessage(error)}
            </Alert>

          )}

          <Stack
            component="form"
            spacing={2}
            onSubmit={event => {

              event.preventDefault();

              void handleScan(manualValue);
            }}
          >

            <TextField
              fullWidth
              label="Enter pass number manually"
              value={manualValue}
              disabled={cameraOpen || isPending}
              onChange={event =>
                setManualValue(event.target.value)
              }
            />

            <Button
              type="submit"
              variant="outlined"
              disabled={
                !canScan ||
                cameraOpen ||
                !manualValue.trim()
              }
            >
              Record {action}
            </Button>

          </Stack>

          {result && (
            <GateScanResult result={result} />
          )}

        </Stack>

      </Paper>

    </Stack>
  );
}