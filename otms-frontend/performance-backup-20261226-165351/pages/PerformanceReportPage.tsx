import { Alert, Box, Button, Typography } from "@mui/material";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import { Link, useParams } from "react-router-dom";
import { useEmployeePerformanceRecord } from "../hooks/useEmployeePerformance";
import EmployeePerformanceForm from "../components/employee/EmployeePerformanceForm";
import PerformanceExportButtons from "../components/common/PerformanceExportButtons";
import { downloadPerformanceCsv } from "../utils/performanceExportUtils";
export default function PerformanceReportPage() {
  const { id } = useParams<{ id: string }>();
  const recordId = id && /^\d+$/.test(id) ? Number(id) : NaN;
  const record = useEmployeePerformanceRecord(recordId);
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Button component={Link} to="/performance/employee" startIcon={<ArrowBackOutlinedIcon />} sx={{ "@media print": { display: "none" } }}>Employee Performance</Button>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Performance Report</Typography>
      </Box>
      {record && <PerformanceExportButtons onPrint={() => window.print()} onExport={() => downloadPerformanceCsv(`demo-performance-${record.employeeCode}.csv`, ["Criterion", "Norm", "Unit", "Achieved", "Maximum marks", "Scored marks", "Remarks"], record.scores.map((s) => [s.name, s.normValue, s.unit, s.achievedValue, s.marks, s.scoredMarks, s.remarks]))} />}
    </Box>
    <Alert severity="info">Demo report — synthetic data only. CSV export uses the saved demo draft; printing uses the visible report.</Alert>
    {record ? <EmployeePerformanceForm key={record.id} record={record} /> : <Alert severity="warning">No demo performance record found. Open an employee evaluation from the listing.</Alert>}
  </Box>;
}
