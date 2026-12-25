import { Button } from "@mui/material";
import {
  DataGrid,
  type GridColDef,
  type GridPaginationModel,
} from "@mui/x-data-grid";
import type { OvertimeCalculationJobResponse as Row } from "../types/overtimeCalculation.types";
export default function OvertimeCalculationJobsTable({
  rows,
  total,
  loading,
  pagination,
  onPaginationChange,
  onRetry,
  retrying,
}: {
  rows: Row[];
  total: number;
  loading: boolean;
  pagination: GridPaginationModel;
  onPaginationChange: (v: GridPaginationModel) => void;
  onRetry?: (id: number) => void;
  retrying: boolean;
}) {
  const columns: GridColDef<Row>[] = [
    { field: "employeeCode", headerName: "Code", width: 100 },
    { field: "employeeName", headerName: "Employee", width: 180 },
    { field: "departmentName", headerName: "Department", width: 140 },
    { field: "workDate", headerName: "Date", width: 120 },
    { field: "status", headerName: "Status", width: 130 },
    { field: "triggerSource", headerName: "Trigger", width: 210 },
    { field: "retryCount", headerName: "Attempts", width: 100 },
    { field: "updatedAt", headerName: "Updated", width: 220 },
    {
      field: "actions",
      headerName: "Actions",
      width: 100,
      renderCell: (p) =>
        onRetry && p.row.status === "FAILED" ? (
          <Button disabled={retrying} onClick={() => onRetry(p.row.id)}>
            Retry
          </Button>
        ) : null,
    },
  ];
  return (
    <DataGrid
      rows={rows}
      columns={columns}
      rowCount={total}
      loading={loading}
      paginationMode="server"
      paginationModel={pagination}
      onPaginationModelChange={onPaginationChange}
      pageSizeOptions={[10, 25, 50, 100]}
      disableColumnSorting
      disableColumnFilter
      disableRowSelectionOnClick
      sx={{ height: 560 }}
    />
  );
}
