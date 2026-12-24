import { useState } from "react";

import {
  Box,
  Chip,
  IconButton,
  Paper,
  Tooltip,
} from "@mui/material";

import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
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

import EditAttendanceDialog from "./EditAttendanceDialog";

// =========================================================
// COMPONENT PROPS
// =========================================================

interface AttendanceTableProps {
  rows: EmployeeAttendance[];
  totalRows: number;
  loading: boolean;
  pagination: GridPaginationModel;
  onPaginationChange: (model: GridPaginationModel) => void;
  onView: (id: number) => void;

  // Permission to update employee attendance.
  canUpdateAttendance: boolean;
}

// =========================================================
// ATTENDANCE TABLE
// =========================================================

export default function AttendanceTable({
  rows,
  totalRows,
  loading,
  pagination,
  onPaginationChange,
  onView,
  canUpdateAttendance,
}: AttendanceTableProps) {

  // =======================================================
  // EDIT ATTENDANCE STATE
  // =======================================================

  const [editingAttendance, setEditingAttendance] =
    useState<EmployeeAttendance | null>(null);

  // =======================================================
  // EDIT ATTENDANCE HANDLERS
  // =======================================================

  /**
   * Open the edit dialog for the selected attendance record.
   */
  const handleEditAttendance = (
    attendance: EmployeeAttendance,
  ) => {
    if (!canUpdateAttendance) {
      return;
    }

    setEditingAttendance(attendance);
  };

  /**
   * Close the edit dialog and clear the selected record.
   */
  const handleCloseEditDialog = () => {
    setEditingAttendance(null);
  };

  // =======================================================
  // TABLE COLUMNS
  // =======================================================

  const columns: GridColDef<EmployeeAttendance>[] = [
    {
      field: "employeeId",
      headerName: "Employee ID",
      width: 130,
      align: "left",
      headerAlign: "left",
      sortable: false,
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

    // =====================================================
    // VIEW AND EDIT ACTIONS
    // =====================================================

    {
      field: "actions",
      headerName: "Actions",
      width: canUpdateAttendance ? 110 : 85,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      align: "center",
      headerAlign: "center",

      renderCell: ({ row }) => (
        <Box
          sx={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 0.5,
            height: "100%",
            width: "100%",
          }}
        >
          {/* View attendance details */}

          <Tooltip title="View attendance details">
            <IconButton
              size="small"
              aria-label="View attendance details"
              onClick={(event) => {
                event.stopPropagation();
                onView(row.id);
              }}
            >
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {/* Edit attendance — permission-based access */}

          {canUpdateAttendance && (
            <Tooltip title="Edit attendance timings">
              <IconButton
                size="small"
                color="primary"
                aria-label="Edit attendance timings"
                onClick={(event) => {
                  event.stopPropagation();
                  handleEditAttendance(row);
                }}
              >
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      ),
    },
  ];

  // =======================================================
  // RENDER ATTENDANCE TABLE
  // =======================================================

  return (
    <>
      <Paper
        variant="outlined"
        sx={{
          height: 600,
          borderRadius: 2,
        }}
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

      {/* =================================================
          EDIT ATTENDANCE DIALOG
          ================================================= */}

      {canUpdateAttendance && editingAttendance && (
        <EditAttendanceDialog
          key={editingAttendance.id}
          open={Boolean(editingAttendance)}
          attendance={editingAttendance}
          onClose={handleCloseEditDialog}
        />
      )}
    </>
  );
}