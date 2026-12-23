import {
  Chip,
  IconButton,
  Paper,
  Tooltip,
} from "@mui/material";

import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

import {
  DataGrid,
  type GridColDef,
  type GridPaginationModel,
} from "@mui/x-data-grid";

import type {
  EmployeeAttendance,
} from "../types/attendanceTypes";

import {
  ATTENDANCE_STATUS_COLORS,
  ATTENDANCE_STATUS_LABELS,
  formatAttendanceDate,
  formatDuration,
  formatPunchTime,
} from "../utils/attendanceUtils";

interface AttendanceTableProps {
  rows: EmployeeAttendance[];
  totalRows: number;
  loading: boolean;
  pagination: GridPaginationModel;
  onPaginationChange: (
    model: GridPaginationModel,
  ) => void;
  onView: (id: number) => void;
}

export default function AttendanceTable({
  rows,
  totalRows,
  loading,
  pagination,
  onPaginationChange,
  onView,
}: AttendanceTableProps) {
  const columns: GridColDef<EmployeeAttendance>[] = [
    {
      field: "employeeId",
      headerName: "Employee Code",
      width: 130,
      align: "left",
      headerAlign: "left",
      sortable: true,
      renderCell: ({ row }) => row.employeeId ?? "—",
    },
    {
      field: "employeeName",
      headerName: "Employee Name",
      flex: 1.5,
      minWidth: 180,
    },
    {
      field: "departmentName",
      headerName: "Department",
      flex: 1,
      minWidth: 140,
    },
    {
      field: "attendanceDate",
      headerName: "Attendance Date",
      minWidth: 145,
      valueFormatter: (value) =>
        formatAttendanceDate(value),
    },
    {
      field: "checkInTime",
      headerName: "Check In",
      minWidth: 110,
      valueFormatter: (value) =>
        formatPunchTime(value),
    },
    {
      field: "checkOutTime",
      headerName: "Check Out",
      minWidth: 110,
      valueFormatter: (value) =>
        formatPunchTime(value),
    },
    {
      field: "workingMinutes",
      headerName: "Duration",
      minWidth: 115,
      valueFormatter: (value) =>
        formatDuration(value),
    },
    {
      field: "status",
      headerName: "Status",
      minWidth: 165,
      renderCell: ({ row }) => (
        <Chip
          size="small"
          variant="outlined"
          label={ATTENDANCE_STATUS_LABELS[row.status]}
          color={ATTENDANCE_STATUS_COLORS[row.status]}
        />
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 85,
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",
      renderCell: ({ row }) => (
        <Tooltip title="View attendance details">
          <IconButton
            size="small"
            aria-label="View attendance details"
            onClick={() => onView(row.id)}
          >
            <VisibilityOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <Paper
      variant="outlined"
      sx={{ height: 600, borderRadius: 2 }}
    >
      <DataGrid
        rows={rows}
        columns={columns}
        loading={loading}
        rowCount={totalRows}
        paginationMode="server"
        paginationModel={pagination}
        onPaginationModelChange={onPaginationChange}
        pageSizeOptions={[10, 25, 50, 100]}
        disableRowSelectionOnClick
        disableColumnMenu
        disableColumnSorting
        disableColumnFilter
        rowHeight={52}
        columnHeaderHeight={48}
        localeText={{
          noRowsLabel: "No attendance records found",
        }}
        sx={{
          border: 0,
          "& .MuiDataGrid-columnHeaders": {
            fontWeight: 600,
          },
        }}
      />
    </Paper>
  );
}