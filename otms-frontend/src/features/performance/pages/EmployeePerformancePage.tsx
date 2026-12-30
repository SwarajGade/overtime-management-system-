import { useState } from "react";

import {
  Box,
  Button,
  Checkbox,
  Divider,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";

import OutpassEmployeeAutocomplete from "../../outpass/components/OutpassEmployeeAutocomplete";

import type { OutpassEmployee } from "../../outpass/flowApi";

import { Alert } from "@mui/material";
import { apiClient } from "../../../services/apiClient";

import PerformanceChartsGrid from "../components/PerformanceChartsGrid";

import { DEMO_PERFORMANCE_DATA, } from "../components/performanceChartDemo";

import type {
  ApiResponse,
  PageResponse,
} from "../../../types/api.types";

// ==========================================
// Types
// ==========================================

interface EmployeeDesignation {
  id: number;
  name: string;
  active: boolean;
}

interface CellDepartment {
  id: number;
  code: string;
  name: string;
  active: boolean;
  cell: boolean;
}

interface KarigerEmployee {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentId: number;
  designation: string | null;
  active: boolean;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const CURRENT_YEAR = new Date().getFullYear();

const YEARS = Array.from(
  { length: 10 },
  (_, index) => CURRENT_YEAR - index,
);

// ==========================================
// Employee Performance Page
// ==========================================

export default function EmployeePerformancePage() {

  // Employee selection

  const [selected, setSelected] =
    useState<OutpassEmployee | null>(null);

  // Performance filters

  const [selectedDesignationId, setDesignationId] =
    useState<string | null>(null);

  const [cellId, setCellId] = useState("");

  const [karigerId, setKarigerId] = useState("");

  const [selectedYears, setSelectedYears] =
    useState<number[]>([
      new Date().getFullYear(),
    ]);

  const [selectedMonths, setSelectedMonths] =
    useState<number[]>([
      new Date().getMonth() + 1,
    ]);
  // ==========================================
  // Fetch Employee Designations
  // ==========================================

  const {
    data: designations = [],
    isLoading: designationsLoading,
    isError: designationsError,
  } = useQuery({
    queryKey: ["employee-designations"],

    queryFn: async ({ signal }) => {
      const response = await apiClient.get<
        ApiResponse<EmployeeDesignation[]>
      >("/employee-designations", {
        signal,
      });

      return response.data.data ?? [];
    },

    staleTime: 5 * 60 * 1000,
  });

  // Default designation: Cell Owner

  const defaultDesignationId = designations.find(
    (designation) =>
      designation.name.trim().toLowerCase() ===
      "all employees" &&
      designation.active,
  )?.id;

  const designationId =
    selectedDesignationId ??
    (defaultDesignationId != null
      ? String(defaultDesignationId)
      : "");

  // ==========================================
  // Fetch Cell Departments
  // ==========================================

  const {
    data: cells = [],
    isLoading: cellsLoading,
    isError: cellsError,
  } = useQuery({
    queryKey: ["performance", "cells"],

    queryFn: async ({ signal }) => {
      const allCells: CellDepartment[] = [];

      let page = 0;

      while (true) {
        const response = await apiClient.get<
          ApiResponse<PageResponse<CellDepartment>>
        >("/departments", {
          params: {
            page,
            size: 100,
            sort: "name,asc",
          },

          signal,
        });

        const result = response.data.data;

        if (!result) {
          throw new Error(
            "Department response is missing",
          );
        }

        // Only active departments marked as Cells

        const cellDepartments = result.content.filter(
          (department) =>
            department.cell === true &&
            department.active === true,
        );

        allCells.push(...cellDepartments);

        page++;

        if (
          page >= result.totalPages ||
          result.content.length === 0
        ) {
          break;
        }
      }

      return allCells;
    },

    staleTime: 5 * 60 * 1000,
  });

  // ==========================================
  // Fetch All Karigers
  //
  // When a Cell is selected, fetch only
  // Karigers belonging to that department.
  //
  // No Main Kariger differentiation.
  // ==========================================

  const {
    data: karigers = [],
    isLoading: karigersLoading,
    isError: karigersError,
  } = useQuery({
    queryKey: [
      "performance",
      "karigers",
      cellId,
    ],

    queryFn: async ({ signal }) => {
      const allKarigers: KarigerEmployee[] = [];

      let page = 0;

      while (true) {
        const response = await apiClient.get<
          ApiResponse<PageResponse<KarigerEmployee>>
        >("/employees", {
          params: {
            page,
            size: 100,
            active: true,
            sort: "fullName,asc",

            // Apply department filter when
            // a Cell is selected

            ...(cellId
              ? {
                departmentId: Number(cellId),
              }
              : {}),
          },

          signal,
        });

        const result = response.data.data;

        if (!result) {
          throw new Error(
            "Employee response is missing",
          );
        }

        // Include all active employees
        // whose designation is Kariger

        const employees = result.content.filter(
          (employee) =>
            employee.active === true &&
            employee.designation
              ?.trim()
              .toLowerCase() === "kariger",
        );

        allKarigers.push(...employees);

        page++;

        if (
          page >= result.totalPages ||
          result.content.length === 0
        ) {
          break;
        }
      }

      return allKarigers;
    },

    staleTime: 5 * 60 * 1000,
  });
  const performanceData = DEMO_PERFORMANCE_DATA.filter(
    (record) =>
      selectedYears.includes(record.year) &&
      selectedMonths.includes(record.month),
  );
  // ==========================================
  // Reset Filters
  // ==========================================

  function resetFilters() {
    setDesignationId(null);
    setCellId("");
    setKarigerId("");

    setSelectedYears([new Date().getFullYear()]);

    setSelectedMonths([new Date().getMonth() + 1]);
  }

  // ==========================================
  // Render Page
  // ==========================================

  return (
    <Stack
      spacing={3}
      sx={{
        width: "100%",
        maxWidth: 1200,
        mx: "auto",
      }}
    >
      {/* Back Button */}

      <Box>
        <Button
          component={Link}
          to="/performance"
          sx={{
            textTransform: "none",
          }}
        >
          Back to Performance Reports
        </Button>
      </Box>

      {/* Page Heading */}

      <Box>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
          }}
        >
          Employee Performance
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            mt: 1,
          }}
        >
          Search and filter employees to view their
          performance and recorded production.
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
          {/* =====================================
              Employee Information
              ===================================== */}

          <Stack
            direction="row"
            spacing={2}
            sx={{
              alignItems: "center",
            }}
          >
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
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                }}
              >
                Employee Information
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
              >
                Select an employee to view their
                performance.
              </Typography>
            </Box>
          </Stack>

          {/* Employee Search */}

          <OutpassEmployeeAutocomplete
            value={selected}
            onChange={setSelected}
            disabled={false}
          />

          {/* Selected Employee Details */}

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
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    {item.label}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                    }}
                  >
                    {item.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}

          <Divider />

          {/* =====================================
              Performance Filters Heading
              ===================================== */}

          <Stack
            direction="row"
            spacing={2}
            sx={{
              alignItems: "center",
            }}
          >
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
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                }}
              >
                Performance Filters
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
              >
                Select employee category and reporting
                period.
              </Typography>
            </Box>
          </Stack>

          {/* =====================================
              Filter Dropdowns
              ===================================== */}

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
              value={designationId}
              disabled={
                designationsLoading ||
                designationsError
              }
              error={designationsError}
              helperText={
                designationsError
                  ? "Unable to load designations"
                  : undefined
              }
              onChange={(event) => {
                setDesignationId(event.target.value);
                setKarigerId("");
              }}
              slotProps={{
                inputLabel: {
                  shrink: true,
                },

                select: {
                  displayEmpty: true,

                  MenuProps: {
                    slotProps: {
                      paper: {
                        sx: {
                          maxHeight: 350,
                        },
                      },
                    },
                  },
                },
              }}
            >
              <MenuItem value="">
                {designationsLoading
                  ? "Loading designations..."
                  : "All Employees"}
              </MenuItem>

              {designations.map((designation) => (
                <MenuItem
                  key={designation.id}
                  value={String(designation.id)}
                >
                  {designation.name}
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
              disabled={
                cellsLoading || cellsError
              }
              error={cellsError}
              helperText={
                cellsError
                  ? "Unable to load cells"
                  : undefined
              }
              onChange={(event) => {
                setCellId(event.target.value);

                // Clear previous Kariger selection

                setKarigerId("");
              }}
              slotProps={{
                inputLabel: {
                  shrink: true,
                },

                select: {
                  displayEmpty: true,

                  MenuProps: {
                    slotProps: {
                      paper: {
                        sx: {
                          maxHeight: 350,
                        },
                      },
                    },
                  },
                },
              }}
            >
              <MenuItem value="">
                {cellsLoading
                  ? "Loading cells..."
                  : "All Cells"}
              </MenuItem>

              {!cellsLoading &&
                !cellsError &&
                cells.length === 0 && (
                  <MenuItem disabled>
                    No cells found
                  </MenuItem>
                )}

              {cells.map((cell) => (
                <MenuItem
                  key={cell.id}
                  value={String(cell.id)}
                >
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
              disabled={
                karigersLoading || karigersError
              }
              error={karigersError}
              helperText={
                karigersError
                  ? "Unable to load Karigers"
                  : undefined
              }
              onChange={(event) => {
                setKarigerId(event.target.value);
              }}
              slotProps={{
                inputLabel: {
                  shrink: true,
                },

                select: {
                  displayEmpty: true,

                  MenuProps: {
                    slotProps: {
                      paper: {
                        sx: {
                          maxHeight: 400,
                        },
                      },
                    },
                  },
                },
              }}
            >
              <MenuItem value="">
                {karigersLoading
                  ? "Loading Karigers..."
                  : "All Karigers"}
              </MenuItem>

              {!karigersLoading &&
                !karigersError &&
                karigers.length === 0 && (
                  <MenuItem disabled>
                    No Karigers found
                  </MenuItem>
                )}

              {karigers.map((kariger) => (
                <MenuItem
                  key={kariger.id}
                  value={String(kariger.id)}
                >
                  {kariger.employeeCode} -{" "}
                  {kariger.fullName}
                </MenuItem>
              ))}
            </TextField>

            <FormControl fullWidth size="small">
              <InputLabel id="performance-year-label" shrink>Year</InputLabel>
              <Select<number[]>
                labelId="performance-year-label"
                multiple
                displayEmpty
                value={selectedYears}
                input={<OutlinedInput label="Year" notched />}
                onChange={(event) => {
                  const value = event.target.value;
                  setSelectedYears(typeof value === "string" ? value.split(",").filter(Boolean).map(Number) : value);
                }}
                renderValue={(selected) => {
                  if (!selected.length) return "Select years";
                  if (selected.length > 2) return `${selected.length} years selected`;
                  return [...selected].sort((a, b) => b - a).join(", ");
                }}
                MenuProps={{ slotProps: { paper: { sx: { maxHeight: 400 } } } }}
              >
                {YEARS.map(item => ({ value: item, label: String(item) })).map(item => (
                  <MenuItem key={item.value} value={item.value}>
                    <Checkbox checked={selectedYears.includes(item.value)} size="small" />
                    <ListItemText primary={item.label} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel id="performance-month-label" shrink>Month</InputLabel>
              <Select<number[]>
                labelId="performance-month-label"
                multiple
                displayEmpty
                value={selectedMonths}
                input={<OutlinedInput label="Month" notched />}
                onChange={(event) => {
                  const value = event.target.value;
                  setSelectedMonths(typeof value === "string" ? value.split(",").filter(Boolean).map(Number) : value);
                }}
                renderValue={(selected) => {
                  if (!selected.length) return "Select months";
                  if (selected.length > 2) return `${selected.length} months selected`;
                  return [...selected].sort((a, b) => a - b).map(item => MONTHS[item - 1]).join(", ");
                }}
                MenuProps={{ slotProps: { paper: { sx: { maxHeight: 400 } } } }}
              >
                {MONTHS.map((name, index) => ({ value: index + 1, label: name })).map(item => (
                  <MenuItem key={item.value} value={item.value}>
                    <Checkbox checked={selectedMonths.includes(item.value)} size="small" />
                    <ListItemText primary={item.label} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

          </Box>

          {/* =====================================
              Filter Actions
              ===================================== */}

          <Stack
            direction="row"
            sx={{
              justifyContent: "flex-end",
            }}
          >
            <Button
              variant="outlined"
              startIcon={<RestartAltOutlinedIcon />}
              onClick={resetFilters}
              sx={{
                textTransform: "none",
              }}
            >
              Reset Filters
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {/* Employee Performance Graphs */}

      {!selected ? (
        <Paper
          variant="outlined"
          sx={{
            p: 4,
            borderRadius: 3,
            textAlign: "center",
          }}
        >
          <PersonOutlineIcon
            sx={{
              fontSize: 48,
              color: "text.secondary",
              mb: 1,
            }}
          />

          <Typography
            variant="h6"
            sx={{ fontWeight: 600 }}
          >
            Select an Employee
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            Select an employee to view their performance
            graphs.
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={2}>
          <Alert severity="info">
            Preview mode — charts currently display
            demonstration data, not actual employee records.
          </Alert>

          {performanceData.length === 0 ? (
            <Alert severity="warning">
              No performance data available for the
              selected reporting period.
            </Alert>
          ) : (
            <PerformanceChartsGrid
              data={performanceData}
            />
          )}
        </Stack>
      )}
    </Stack>
  );
}  