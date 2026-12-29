import { Box, Button, Paper, Typography } from "@mui/material";
import { DataGrid, type GridColDef, type GridPaginationModel } from "@mui/x-data-grid";
import type { EmployeePerformanceSummary } from "../../types/performanceSummary.types";
import PerformanceGradeChip from "../common/PerformanceGradeChip";
import PerformanceStatusChip from "../common/PerformanceStatusChip";
import { formatPercentage } from "../../utils/performanceGradeUtils";
export interface EmployeeTableProps {
  rows: EmployeePerformanceSummary[]; onView?: (row: EmployeePerformanceSummary) => void; title?: string;
  total: number; pagination: GridPaginationModel; onPaginationChange: (model: GridPaginationModel) => void; loading?: boolean;
}
export default function EmployeePerformanceTable({ rows, onView, title = "Employee Performance", total, pagination, onPaginationChange, loading = false }: EmployeeTableProps) {
  const columns: GridColDef<EmployeePerformanceSummary>[] = [
    { field: "employeeCode", headerName: "Code", width: 115 },
    { field: "employeeName", headerName: "Employee", flex: 1, minWidth: 180 },
    { field: "departmentName", headerName: "Department", flex: 1, minWidth: 155 },
    { field: "totalMarks", headerName: "Total", type: "number", width: 90 },
    { field: "scoredMarks", headerName: "Scored", type: "number", width: 90, renderCell: ({ row }) => row.scoredMarks.toFixed(2) },
    { field: "percentage", headerName: "Score %", type: "number", width: 105, renderCell: ({ row }) => formatPercentage(row.percentage) },
    { field: "grade", headerName: "Grade", width: 80, renderCell: ({ row }) => <PerformanceGradeChip grade={row.grade} /> },
    { field: "status", headerName: "Status", width: 170, renderCell: ({ row }) => <PerformanceStatusChip status={row.status} /> },
  ];
  if (onView) columns.push({ field: "actions", headerName: "Action", width: 90, renderCell: ({ row }) => <Button size="small" onClick={() => onView(row)}>View</Button> });
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, minWidth: 0 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1.5 }}>{title}</Typography>
    <Box sx={{ height: 430, width: "100%" }}>
      <DataGrid rows={rows} columns={columns.map(c => ({ ...c, sortable: false, filterable: false }))} rowHeight={44} columnHeaderHeight={44}
        disableRowSelectionOnClick disableColumnMenu paginationMode="server" paginationModel={pagination}
        onPaginationModelChange={onPaginationChange} rowCount={total} pageSizeOptions={[10, 25, 50, 100]} loading={loading}
        localeText={{ noRowsLabel: "No evaluation records match these filters" }} sx={{ border: 0 }} />
    </Box>
  </Paper>;
}
