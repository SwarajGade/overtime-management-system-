import { useState } from "react";

import {
  Box,
  Button,
  Divider,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { Link } from "react-router-dom";

import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";

import OutpassEmployeeAutocomplete from "../../outpass/components/OutpassEmployeeAutocomplete";

import type { OutpassEmployee } from "../../outpass/flowApi";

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

const CURRENT_YEAR = new Date().getFullYear();

const YEARS = Array.from({ length: 10 }, (_, index) => CURRENT_YEAR - index);

// Temporary dropdown data
const EMPLOYEE_TYPES = [
  { id: "MAIN_KARIGER", name: "Main Kariger" },
  { id: "KARIGER", name: "Kariger" },
];

const CELLS = [
  { id: 1, name: "Cell 1" },
  { id: 2, name: "Cell 2" },
  { id: 3, name: "Cell 3" },
];

const KARIGERS = [
  { id: 1, name: "Kariger 1" },
  { id: 2, name: "Kariger 2" },
];

export default function EmployeePerformancePage() {
  // Employee selection

  const [selected, setSelected] = useState<OutpassEmployee | null>(null);

  // Performance filters

  const [employeeType, setEmployeeType] = useState("");
  const [cellId, setCellId] = useState("");
  const [karigerId, setKarigerId] = useState("");

  const [year, setYear] = useState(new Date().getFullYear());

  const [month, setMonth] = useState(new Date().getMonth() + 1);

  function resetFilters() {
    setEmployeeType("");
    setCellId("");
    setKarigerId("");
    setYear(new Date().getFullYear());
    setMonth(new Date().getMonth() + 1);
  }

  return (
    <Stack
      spacing={3}
      sx={{
        width: "100%",
        maxWidth: 1200,
        mx: "auto",
      }}
    >
      {/* Back button */}

      <Box>
        <Button
          component={Link}
          to="/performance"
          sx={{ textTransform: "none" }}
        >
          Back to Performance Reports
        </Button>
      </Box>

      {/* Page heading */}

      <Box>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Employee Performance
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Search and filter employees to view their performance and recorded
          production.
        </Typography>
      </Box>

      <Paper
        variant="outlined"
        sx={{
          borderRadius: 3,
          overflow: "hidden",
          width: "100%",
        }}
      >
        <Stack
          spacing={3}
          sx={{
            p: {
              xs: 2,
              sm: 3,
              lg: 4,
            },
          }}
        >
          {/* Employee Information */}

          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Box
              sx={{
                p: 1.5,
                display: "flex",
                borderRadius: 2,
                bgcolor: "action.hover",
                color: "primary.main",
              }}
            >
              <PersonOutlineIcon />
            </Box>

            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Employee Information
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Select an employee to view their performance.
              </Typography>
            </Box>
          </Stack>

          {/* Employee search */}

          <OutpassEmployeeAutocomplete
            value={selected}
            onChange={setSelected}
            disabled={false}
          />

          {/* Selected employee details */}

          {selected && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(3, minmax(0, 1fr))",
                },
                gap: 2,
                p: 2,
                bgcolor: "action.hover",
                borderRadius: 2,
              }}
            >
              {[
                {
                  label: "Employee Code",
                  value: selected.employeeCode,
                },
                {
                  label: "Employee Name",
                  value: selected.fullName,
                },
                {
                  label: "Department",
                  value: selected.departmentName,
                },
              ].map((item) => (
                <Box key={item.label}>
                  <Typography variant="caption" color="text.secondary">
                    {item.label}
                  </Typography>

                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {item.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}

          <Divider />

          {/* Performance Filters heading */}

          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Box
              sx={{
                p: 1.5,
                display: "flex",
                borderRadius: 2,
                bgcolor: "action.hover",
                color: "primary.main",
              }}
            >
              <FilterAltOutlinedIcon />
            </Box>

            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Performance Filters
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Select employee category and reporting period.
              </Typography>
            </Box>
          </Stack>

          {/* Filter dropdowns */}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, minmax(0, 1fr))",
                md: "repeat(3, minmax(0, 1fr))",
                lg: "repeat(5, minmax(0, 1fr))",
              },
              gap: 2,
            }}
          >
            {/* Employee Type */}

            <TextField
              select
              fullWidth
              size="small"
              label="Employee Type"
              value={employeeType}
              onChange={(event) => {
                setEmployeeType(event.target.value);
                setKarigerId("");
              }}
              slotProps={{
                inputLabel: { shrink: true },
                select: { displayEmpty: true },
              }}
            >
              <MenuItem value="">All Employees</MenuItem>

              {EMPLOYEE_TYPES.map((type) => (
                <MenuItem key={type.id} value={type.id}>
                  {type.name}
                </MenuItem>
              ))}
            </TextField>

            {/* Cell */}

            <TextField
              select
              fullWidth
              size="small"
              label="Cell"
              value={cellId}
              onChange={(event) => {
                setCellId(event.target.value);
                setKarigerId("");
              }}
              slotProps={{
                inputLabel: { shrink: true },
                select: { displayEmpty: true },
              }}
            >
              <MenuItem value="">All Cells</MenuItem>

              {CELLS.map((cell) => (
                <MenuItem key={cell.id} value={String(cell.id)}>
                  {cell.name}
                </MenuItem>
              ))}
            </TextField>

            {/* Kariger */}

            <TextField
              select
              fullWidth
              size="small"
              label="Kariger"
              value={karigerId}
              onChange={(event) => setKarigerId(event.target.value)}
              slotProps={{
                inputLabel: { shrink: true },
                select: { displayEmpty: true },
              }}
            >
              <MenuItem value="">All Karigers</MenuItem>

              {KARIGERS.map((kariger) => (
                <MenuItem key={kariger.id} value={String(kariger.id)}>
                  {kariger.name}
                </MenuItem>
              ))}
            </TextField>

            {/* Year */}

            <TextField
              select
              fullWidth
              size="small"
              label="Year"
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
            >
              {YEARS.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </TextField>

            {/* Month */}

            <TextField
              select
              fullWidth
              size="small"
              label="Month"
              value={month}
              onChange={(event) => setMonth(Number(event.target.value))}
            >
              {MONTHS.map((name, index) => (
                <MenuItem key={name} value={index + 1}>
                  {name}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          {/* Filter actions */}

          <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
            <Button
              variant="outlined"
              startIcon={<RestartAltOutlinedIcon />}
              onClick={resetFilters}
              sx={{ textTransform: "none" }}
            >
              Reset Filters
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Stack>
  );
}
