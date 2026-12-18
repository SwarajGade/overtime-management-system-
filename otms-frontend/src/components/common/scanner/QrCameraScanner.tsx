import {
  Box,
  Typography,
} from "@mui/material";

import QrCodeScannerOutlinedIcon from
  "@mui/icons-material/QrCodeScannerOutlined";

import { useQrScanner } from
  "../../../hooks/useQrScanner";

interface QrCameraScannerProps {
  enabled: boolean;
  onScan: (value: string) => void;
  onError: (message: string) => void;
}

export default function QrCameraScanner({
  enabled,
  onScan,
  onError,
}: QrCameraScannerProps) {

  const { videoRef } = useQrScanner({
    enabled,
    onScan,
    onError,
  });

  return (
    <Box
      sx={{
        position: "relative",
        bgcolor: "#111827",
        borderRadius: 2,
        overflow: "hidden",
        aspectRatio: "4 / 3",
        width: "100%",
        maxWidth: 600,
        mx: "auto",
      }}
    >

      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: enabled ? "block" : "none",
        }}
      />

      {enabled ? (

        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "55%",
            aspectRatio: "1",
            border: "3px solid #22c55e",
            borderRadius: 2,
            pointerEvents: "none",
          }}
        />

      ) : (

        <Box
          sx={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
            color: "#fff",
          }}
        >

          <QrCodeScannerOutlinedIcon
            sx={{ fontSize: 64 }}
          />

          <Typography>
            Camera is ready to start
          </Typography>

        </Box>
      )}

    </Box>
  );
}