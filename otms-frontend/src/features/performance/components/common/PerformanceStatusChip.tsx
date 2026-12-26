import { Chip } from "@mui/material";
export default function PerformanceStatusChip({ status }: { status: string }) {
  const color = status === "APPROVED" ? "success" : status === "REJECTED" ? "error" :
    status.startsWith("PENDING") || status === "SUBMITTED" ? "warning" : "default";
  return <Chip size="small" label={status.replace(/_/g, " ")} color={color} variant="outlined" />;
}
