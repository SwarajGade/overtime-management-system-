import { Box, Paper, Typography } from "@mui/material";
import type { DepartmentPerformanceSummary } from "../../types/performanceSummary.types";
import { formatPercentage } from "../../utils/performanceGradeUtils";
export default function DepartmentSummaryCard({ department }: { department: DepartmentPerformanceSummary }) {
  const metrics = [["Employees", department.totalEmployees], ["Evaluated", department.evaluatedEmployees],
    ["Pending", department.pendingEvaluations], ["Average", department.evaluatedEmployees ? formatPercentage(department.averagePercentage) : "—"]];
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>{department.departmentName}</Typography>
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 2 }}>
      {metrics.map(([label, value]) => <Box key={label}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="h6" sx={{ fontWeight: 700 }}>{value}</Typography></Box>)}
    </Box>
  </Paper>;
}
