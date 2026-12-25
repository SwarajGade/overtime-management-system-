import { Button, Stack, Chip } from "@mui/material";
import {
  DataGrid,
  type GridColDef,
  type GridPaginationModel,
} from "@mui/x-data-grid";
import type { OvertimeCalculationResponse as Row } from "../types/overtimeCalculation.types";
import {
  duration,
  money,
  statusLabel,
} from "../utils/overtimeCalculationUtils";
export default function OvertimeCalculationTable({
  rows,
  total,
  loading,
  pagination,
  onPaginationChange,
  onView,
  onRecalculate,
}: {
  rows: Row[];
  total: number;
  loading: boolean;
  pagination: GridPaginationModel;
  onPaginationChange: (v: GridPaginationModel) => void;
  onView: (id: number) => void;
  onRecalculate?: (r: Row) => void;
}) {
  const columns: GridColDef<Row>[] = [
    { field: "employeeCode", headerName: "Code", width: 100 },
    { field: "employeeName", headerName: "Employee", width: 180 },
    { field: "departmentName", headerName: "Department", width: 140 },
    { field: "workDate", headerName: "Date", width: 120 },
    { field: "checkInTime", headerName: "In", width: 100 },
    { field: "checkOutTime", headerName: "Out", width: 100 },
    {
      field: "approvedOtMinutes",
      headerName: "Approved",
      width: 110,
      renderCell: (p) => duration(p.row.approvedOtMinutes),
    },
    {
      field: "completedOtMinutes",
      headerName: "Actual OT",
      width: 110,
      renderCell: (p) =>
        p.row.calculationCurrent ? duration(p.row.completedOtMinutes) : "—",
    },
    {
      field: "extra",
      headerName: "Extra OT",
      width: 110,
      renderCell: (p) =>
        p.row.calculationCurrent && p.row.completedOtMinutes != null
          ? duration(
              Math.max(0, p.row.completedOtMinutes - p.row.approvedOtMinutes),
            )
          : "—",
    },
    {
      field: "payableOtMinutes",
      headerName: "Payable",
      width: 110,
      renderCell: (p) =>
        p.row.calculationCurrent ? duration(p.row.payableOtMinutes) : "—",
    },
    {
      field: "otAmount",
      headerName: "Amount",
      width: 130,
      renderCell: (p) =>
        p.row.calculationCurrent ? money(p.row.otAmount) : "—",
    },
    {
      field: "status",
      headerName: "Status",
      width: 210,
      renderCell: (p) => (
        <Chip
          size="small"
          label={
            p.row.status === "CALCULATED" && !p.row.calculationCurrent
              ? "Result not current"
              : statusLabel(p.row.status)
          }
          color={
            p.row.calculationCurrent
              ? "success"
              : p.row.status === "FAILED"
                ? "error"
                : "default"
          }
        />
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 210,
      renderCell: (p) => (
        <Stack direction="row">
          <Button size="small" onClick={() => onView(p.row.id)}>
            View
          </Button>
          {onRecalculate && p.row.status !== "LOCKED" && (
            <Button size="small" onClick={() => onRecalculate(p.row)}>
              Recalculate
            </Button>
          )}
        </Stack>
      ),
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
      disableRowSelectionOnClick
      disableColumnFilter
      disableColumnSorting
      sx={{ height: 560 }}
    />
  );
}
