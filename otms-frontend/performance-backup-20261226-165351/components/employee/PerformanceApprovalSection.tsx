import { Alert, Box, Paper, Typography } from "@mui/material";
import type { PerformanceApproval } from "../../types/employeePerformance.types";
export default function PerformanceApprovalSection({ approvals }: { approvals: PerformanceApproval[] }) {
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Approval History</Typography>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" }, gap: 2 }}>
      {approvals.map((approval) => <Box key={approval.role} sx={{ border: 1, borderColor: "divider", borderRadius: 2, p: 2 }}>
        <Typography sx={{ fontWeight: 600 }}>{approval.role}</Typography>
        <Typography variant="body2" color="text.secondary">Status: {approval.action}</Typography>
        <Typography variant="body2">Approver: {approval.approverName ?? "—"}</Typography>
        <Typography variant="body2">Date: {approval.actionAt ?? "—"}</Typography>
        <Typography variant="body2">Remarks: {approval.remarks || "—"}</Typography>
      </Box>)}
    </Box>
    <Alert severity="info" sx={{ mt: 2 }}>Submit, approve and reject will be enabled only after backend workflow and authorization are implemented.</Alert>
  </Paper>;
}
