import {
    Box,
    MenuItem,
    Paper,
    TextField,
} from "@mui/material";

import type {
    PerformanceDepartmentOption,
    PerformanceSummaryFilters,
} from "../../types/performanceSummary.types";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

interface Props {
  filters: PerformanceSummaryFilters;
  departments?: PerformanceDepartmentOption[];
  onChange: (filters: PerformanceSummaryFilters) => void;
}

export default function PerformanceFilters({
  filters,
  departments,
  onChange,
}: Props) {
  const currentYear = new Date().getFullYear();

  const years = Array.from(
    { length: 7 },
    (_, index) => currentYear - 5 + index,
  );

  const options = departments && filters.departmentId !== null && !departments.some(d => d.id === filters.departmentId)
    ? [...departments, { id: filters.departmentId, name: "Selected department" }] : departments;

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 2,
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            md: "180px 140px minmax(220px, 1fr)",
          },
          gap: 2,
        }}
      >
        <TextField
          select
          fullWidth
          size="small"
          label="Month"
          value={filters.month}
          onChange={(event) =>
            onChange({
              ...filters,
              month: Number(event.target.value),
            })
          }
        >
          {MONTHS.map((month, index) => (
            <MenuItem key={month} value={index + 1}>
              {month}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          fullWidth
          size="small"
          label="Year"
          value={filters.year}
          onChange={(event) =>
            onChange({
              ...filters,
              year: Number(event.target.value),
            })
          }
        >
          {years.map((year) => (
            <MenuItem key={year} value={year}>
              {year}
            </MenuItem>
          ))}
        </TextField>

        {options && <TextField
          select
          fullWidth
          size="small"
          label="Department"
          value={filters.departmentId ?? ""}
          onChange={(event) =>
            onChange({
              ...filters,
              departmentId:
                event.target.value === ""
                  ? null
                  : Number(event.target.value),
            })
          }
        >
          <MenuItem value="">
            All Departments
          </MenuItem>

          {options.map((department) => (
            <MenuItem
              key={department.id}
              value={department.id}
            >
              {department.name}
            </MenuItem>
          ))}
        </TextField>}
      </Box>
    </Paper>
  );
}
