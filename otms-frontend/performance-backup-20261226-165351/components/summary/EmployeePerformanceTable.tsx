import { Box, Button, Paper, Typography } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import type { EmployeePerformanceSummary } from "../../types/performanceSummary.types";
import PerformanceGradeChip from "../common/PerformanceGradeChip";
import PerformanceStatusChip from "../common/PerformanceStatusChip";
import { formatPercentage } from "../../utils/performanceGradeUtils";
export default function EmployeePerformanceTable({ rows, onView, title = "Employee Performance" }: {
  rows: EmployeePerformanceSummary[]; onView?: (row: EmployeePerformanceSummary) => void; title?: string;
}) {
  const columns: GridColDef<EmployeePerformanceSummary>[] = [
    { field: "employeeCode", headerName: "Code", width: 115 },
    { field: "employeeName", headerName: "Employee", flex: 1, minWidth: 180 },
    { field: "departmentName", headerName: "Department", flex: 1, minWidth: 155 },
    { field: "totalMarks", headerName: "Total", type: "number", width: 80 },
    { field: "scoredMarks", headerName: "Scored", type: "number", width: 85, renderCell: ({ row }) => row.scoredMarks.toFixed(2) },
    { field: "percentage", headerName: "Score %", type: "number", width: 105, renderCell: ({ row }) => formatPercentage(row.percentage) },
    { field: "grade", headerName: "Grade", width: 80, renderCell: ({ row }) => <PerformanceGradeChip grade={row.grade} /> },
    { field: "status", headerName: "Status", width: 160, renderCell: ({ row }) => <PerformanceStatusChip status={row.status} /> },
  ];
  if (onView) columns.push({ field: "actions", headerName: "Action", width: 90, sortable: false, filterable: false,
    renderCell: ({ row }) => <Button size="small" onClick={() => onView(row)}>View</Button> });
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, minWidth: 0 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1.5 }}>{title}</Typography>
    <Box sx={{ height: 380, width: "100%" }}>
      <DataGrid rows={rows} columns={columns} rowHeight={44} columnHeaderHeight={44} disableRowSelectionOnClick
        initialState={{ pagination: { paginationModel: { page: 0, pageSize: 10 } } }} pageSizeOptions={[10, 25, 50]}
        localeText={{ noRowsLabel: "No evaluation records for the selected period" }} sx={{ border: 0 }} />
    </Box>
  </Paper>;
}
