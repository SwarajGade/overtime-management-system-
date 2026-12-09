import { Alert } from "@mui/material";

interface ErrorAlertProps {
  message: string;
  onClose?: () => void;
}

export default function ErrorAlert({
  message,
  onClose,
}: ErrorAlertProps) {
  return (
    <Alert
      severity="error"
      onClose={onClose}
      sx={{ mb: 2 }}
    >
      {message}
    </Alert>
  );
}