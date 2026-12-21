import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  CircularProgress,
} from "@mui/material";

import PrintPreviewDialog from
  "../../../components/common/printing/PrintPreviewDialog";

import { useThermalPrint } from
  "../../../hooks/useThermalPrint";

import { getErrorMessage } from
  "../../../utils/errorUtils";

import { flowApi } from "../flowApi";

import type { OutpassPrintData } from
  "../types/outpass.types";

import OutpassReceipt from "./OutpassReceipt";

interface OutpassPrintDialogProps {
  open: boolean;
  data: OutpassPrintData | null;
  onClose: () => void;
}

const PRINTABLE_STATUSES = new Set([
  "APPROVED",
  "VERIFIED",
  "EXITED",
]);

export default function OutpassPrintDialog({
  open,
  data,
  onClose,
}: OutpassPrintDialogProps) {

  const [qrImageUrl, setQrImageUrl] =
    useState("");

  const [qrLoaded, setQrLoaded] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const passId = data?.id;

  const canPrint =
    data != null &&
    PRINTABLE_STATUSES.has(data.status);

  const { printRef, handlePrint } =
    useThermalPrint(
      data
        ? `Outpass-${data.passNumber}`
        : "Outpass",
    );

  useEffect(() => {

    if (!open || !passId || !canPrint) {
      return;
    }

    const controller = new AbortController();

    let objectUrl: string | undefined;

    setQrImageUrl("");
    setQrLoaded(false);
    setError("");
    setLoading(true);

    async function loadQr() {

      try {

        const blob = await flowApi.qr(
          passId!,
          controller.signal,
        );

        if (controller.signal.aborted) {
          return;
        }

        objectUrl = URL.createObjectURL(blob);

        setQrImageUrl(objectUrl);

      } catch (err) {

        if (!controller.signal.aborted) {
          setError(getErrorMessage(err));
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadQr();

    return () => {

      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };

  }, [open, passId, canPrint]);

  return (
    <PrintPreviewDialog
      open={open}
      title="Outpass Print Preview"
      onClose={onClose}
      onPrint={() => handlePrint()}
      printDisabled={
        !canPrint ||
        loading ||
        !qrLoaded ||
        !!error
      }
    >

      {!canPrint ? (

        <Alert severity="warning">
          This outpass is not available for printing.
        </Alert>

      ) : loading ? (

        <Box sx={{ p: 4 }}>
          <CircularProgress size={32} />
        </Box>

      ) : error ? (

        <Alert severity="error">
          {error}
        </Alert>

      ) : data && qrImageUrl ? (

        <OutpassReceipt
          ref={printRef}
          data={data}
          qrImageUrl={qrImageUrl}
          onQrLoad={() => setQrLoaded(true)}
          onQrError={() => {
            setQrLoaded(false);
            setError("Unable to load outpass QR code");
          }}
        />

      ) : null}

    </PrintPreviewDialog>
  );
}
