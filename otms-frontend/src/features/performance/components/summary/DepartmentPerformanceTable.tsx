import { Box, Paper, Typography } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import type { DepartmentPerformanceSummary } from "../../types/performanceSummary.types";
import { formatPercentage } from "../../utils/performanceGradeUtils";
const columns: GridColDef<DepartmentPerformanceSummary>[] = [
  { field: "departmentName", headerName: "Department", flex: 1, minWidth: 190 },
  { field: "totalEmployees", headerName: "Employees", type: "number", width: 115 },
  { field: "evaluatedEmployees", headerName: "Evaluated", type: "number", width: 115 },
  { field: "pendingEvaluations", headerName: "Pending", type: "number", width: 105 },
  { field: "averagePercentage", headerName: "Avg. score", type: "number", width: 130,
    renderCell: ({ row }) => row.evaluatedEmployees ? formatPercentage(row.averagePercentage) : "—" },
];
export default function DepartmentPerformanceTable({ rows }: { rows: DepartmentPerformanceSummary[] }) {
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, minWidth: 0 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1.5 }}>Department Performance</Typography>
    <Box sx={{ height: 300, width: "100%" }}>
      <DataGrid rows={rows} columns={columns} rowHeight={44} columnHeaderHeight={44}
        disableRowSelectionOnClick initialState={{ pagination: { paginationModel: { page: 0, pageSize: 10 } } }}
        pageSizeOptions={[10, 25, 50]} sx={{ border: 0 }} />
    </Box>
  </Paper>;
}
