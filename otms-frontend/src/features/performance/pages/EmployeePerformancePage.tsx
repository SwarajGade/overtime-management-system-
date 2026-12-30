import { useState } from "react";

import {
  Box,
  Button,
  Checkbox,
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

import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import { Chip, Tooltip } from "@mui/material";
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

  // Default designation: All Employees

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

  return (
    <Stack spacing={2} sx={{ width: "100%" }}>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
        <Button component={Link} to="/performance" size="small"
          startIcon={<ArrowBackOutlinedIcon />} sx={{ textTransform: "none", px: 0 }}>
          Performance Reports
        </Button>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Employee Performance
        </Typography>
      </Stack>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
        <Stack spacing={2}>
          <Stack direction="row" sx={{ alignItems: "center", gap: 2, flexWrap: "wrap" }}>
            <Box sx={{ flex: "1 1 320px", minWidth: 0 }}>
              <OutpassEmployeeAutocomplete value={selected} onChange={setSelected} disabled={false} />
            </Box>
            {selected && (
              <Stack direction="row" sx={{ flex: "1 1 240px", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
                <Chip size="small" label={selected.employeeCode} />
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{selected.fullName}</Typography>
                <Typography variant="body2" color="text.secondary">{selected.departmentName}</Typography>
              </Stack>
            )}
          </Stack>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))", lg: "repeat(5, minmax(0, 1fr)) auto" }, gap: 1.5, alignItems: "start" }}>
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

            <Button variant="outlined" size="small" startIcon={<RestartAltOutlinedIcon />}
              onClick={resetFilters} sx={{ minHeight: 40, textTransform: "none", whiteSpace: "nowrap" }}>
              Reset
            </Button>
          </Box>
        </Stack>
      </Paper>
      {!selected ? (
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <PersonOutlineIcon color="action" />
            <Typography variant="body2" color="text.secondary">
              Select an employee to view performance graphs.
            </Typography>
          </Stack>
        </Paper>
      ) : (
        <Stack spacing={1.5}>
          <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Performance Overview</Typography>
            <Tooltip title="Charts use demonstration data filtered by year and month, not the selected employee's actual records.">
              <Chip size="small" color="warning" variant="outlined" label="Demo data — not employee records" />
            </Tooltip>
          </Stack>
          {performanceData.length === 0 ? (
            <Alert severity="info">No demo data for the selected reporting period.</Alert>
          ) : (
            <PerformanceChartsGrid data={performanceData} />
          )}
        </Stack>
      )}
    </Stack>
  );
}
