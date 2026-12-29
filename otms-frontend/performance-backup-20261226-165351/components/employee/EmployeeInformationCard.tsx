import { Box, Paper, Typography } from "@mui/material";
import type { EmployeePerformanceRecord } from "../../types/employeePerformance.types";
import PerformanceStatusChip from "../common/PerformanceStatusChip";
export default function EmployeeInformationCard({ record }: { record: EmployeePerformanceRecord }) {
  const period = new Date(record.year, record.month - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
      <Typography variant="h6" sx={{ fontWeight: 600 }}>Employee Information</Typography><PerformanceStatusChip status={record.status} />
    </Box>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(5, minmax(0, 1fr))" }, gap: 2 }}>
      {[["Code", record.employeeCode], ["Employee", record.employeeName], ["Department", record.departmentName],
        ["Period", period], ["Calendar quarter", record.quarter]].map(([label, value]) =>
        <Box key={label}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography sx={{ fontWeight: 600 }}>{value}</Typography></Box>)}
    </Box>
  </Paper>;
}
