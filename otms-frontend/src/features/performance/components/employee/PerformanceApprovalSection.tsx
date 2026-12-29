import { Alert, Box, Paper, Typography } from "@mui/material";
import type { PerformanceApproval } from "../../types/employeePerformance.types";
import PerformanceStatusChip from "../common/PerformanceStatusChip";
export default function PerformanceApprovalSection({ approvals }: { approvals: PerformanceApproval[] }) {
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Approval History</Typography>
    {!approvals.length ? <Alert severity="info">No workflow events recorded.</Alert> : <Box sx={{ display: "grid", gap: 1 }}>
      {approvals.map(approval => <Box key={approval.id} sx={{ border: 1, borderColor: "divider", borderRadius: 2, p: 1.5, display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center" }}>
        <PerformanceStatusChip status={approval.action} />
        <Typography sx={{ fontWeight: 600 }}>{approval.approverName}</Typography>
        <Typography variant="body2" color="text.secondary">{new Date(approval.actionAt).toLocaleString("en-IN")}</Typography>
        <Typography variant="body2">{approval.remarks || "—"}</Typography>
      </Box>)}
    </Box>}
  </Paper>;
}
