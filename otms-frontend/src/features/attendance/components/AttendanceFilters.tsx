import {
    Box,
    Button,
    InputAdornment,
    MenuItem,
    Paper,
    TextField,
} from "@mui/material";

import RestartAltIcon from "@mui/icons-material/RestartAlt";
import SearchIcon from "@mui/icons-material/Search";

import type {
    EmployeeAttendanceStatus,
    AttendanceFilters as Filters,
} from "../types/attendanceTypes";

import {
    ATTENDANCE_STATUS_LABELS,
} from "../utils/attendanceUtils";

export interface DepartmentOption {
  id: number;
  name: string;
}

interface AttendanceFiltersProps {
  filters: Filters;
  departments?: DepartmentOption[];
  onChange: (filters: Filters) => void;
  onReset: () => void;
}

export default function AttendanceFilters({
  filters,
  departments = [],
  onChange,
  onReset,
}: AttendanceFiltersProps) {
  function update<K extends keyof Filters>(
    key: K,
    value: Filters[K],
  ) {
    onChange({
      ...filters,
      [key]: value,
    });
  }

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "2fr repeat(4, 1fr) auto",
          },
          gap: 2,
          alignItems: "center",
        }}
      >
        <TextField
          size="small"
          label="Search employee"
          value={filters.search ?? ""}
          onChange={(event) =>
            update("search", event.target.value || undefined)
          }
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />

        <TextField
          type="date"
          size="small"
          label="From date"
          value={filters.fromDate ?? ""}
          onChange={(event) =>
            update("fromDate", event.target.value || undefined)
          }
          slotProps={{
            inputLabel: { shrink: true },
          }}
        />

        <TextField
          type="date"
          size="small"
          label="To date"
          value={filters.toDate ?? ""}
          onChange={(event) =>
            update("toDate", event.target.value || undefined)
          }
          slotProps={{
            inputLabel: { shrink: true },
          }}
        />

        <TextField
          select
          size="small"
          label="Department"
          value={filters.departmentId ?? ""}
          onChange={(event) =>
            update(
              "departmentId",
              event.target.value
                ? Number(event.target.value)
                : undefined,
            )
          }
        >
          <MenuItem value="">All Departments</MenuItem>

          {departments.map((department) => (
            <MenuItem
              key={department.id}
              value={department.id}
            >
              {department.name}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Status"
          value={filters.status ?? ""}
          onChange={(event) =>
            update(
              "status",
              (event.target.value ||
                undefined) as EmployeeAttendanceStatus | undefined,
            )
          }
        >
          <MenuItem value="">All Statuses</MenuItem>

          {Object.entries(ATTENDANCE_STATUS_LABELS).map(
            ([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ),
          )}
        </TextField>

        <Button
          variant="outlined"
          color="inherit"
          startIcon={<RestartAltIcon />}
          onClick={onReset}
        >
          Reset
        </Button>
      </Box>
    </Paper>
  );
}