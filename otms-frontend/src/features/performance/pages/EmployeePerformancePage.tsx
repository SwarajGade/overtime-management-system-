
import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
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
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";

import OutpassEmployeeAutocomplete from "../../outpass/components/OutpassEmployeeAutocomplete";

import type { OutpassEmployee } from "../../outpass/flowApi";

import { apiClient } from "../../../services/apiClient";

import PerformanceChartsGrid from "../components/PerformanceChartsGrid";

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

interface EmployeePerformanceRecord {
  id: number;
  year: number;
  period: string;
  workingDays: number | null;
  production: number | null;
  dayAverage: number | null;
  efficiency: number | null;
  grade: string | null;
  gradeLabel: string | null;
  costPerGram: number | null;
  cash: number | null;
  absenteeism: number | null;
  absenteeismGrade: string | null;
}

// ==========================================
// Employee Performance Page
// ==========================================

export default function EmployeePerformancePage() {

  // ==========================================
  // Employee Selection
  // ==========================================

  const [selected, setSelected] =
    useState<OutpassEmployee | null>(null);

  // ==========================================
  // Performance Filters
  // ==========================================

  const [selectedDesignationId, setDesignationId] =
    useState<string | null>(null);

  const [cellId, setCellId] = useState("");

  const [karigerId, setKarigerId] = useState("");

  // Empty means All Years

  const [selectedYears, setSelectedYears] =
    useState<number[]>([]);

  // Empty means All Reporting Periods

  const [selectedPeriods, setSelectedPeriods] =
    useState<string[]>([]);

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

  // ==========================================
  // Fetch Actual Imported Performance Records
  // ==========================================

  const {
    data: importedPerformance = [],
    isLoading: performanceLoading,
    isError: performanceError,
  } = useQuery({
    queryKey: [
      "employee-performance",
      selected?.id,
    ],

    queryFn: async ({ signal }) => {
      if (!selected) {
        return [];
      }

      const response = await apiClient.get<
        ApiResponse<EmployeePerformanceRecord[]>
      >(
        `/performance/employee-import/employee/${selected.id}`,
        { signal },
      );

      return response.data.data ?? [];
    },

    enabled: selected?.id != null,

    staleTime: 5 * 60 * 1000,
  });

  // ==========================================
  // Available Years
  // ==========================================

  const availableYears = [
    ...new Set(
      importedPerformance.map(
        (record) => record.year,
      ),
    ),
  ].sort((a, b) => b - a);

  // ==========================================
  // Available Reporting Periods
  // Based on Selected Years
  // ==========================================

  const availablePeriods = [
    ...new Set(
      importedPerformance
        .filter((record) =>
          selectedYears.length === 0
            ? true
            : selectedYears.includes(record.year),
        )
        .map((record) => record.period),
    ),
  ];

  // ==========================================
  // Reporting Period Select All
  // ==========================================

  const allPeriodsSelected =
    availablePeriods.length > 0 &&
    availablePeriods.every((period) =>
      selectedPeriods.includes(period),
    );

  const somePeriodsSelected =
    selectedPeriods.length > 0 &&
    !allPeriodsSelected;

  // ==========================================
  // Filter Actual Performance Records
  // ==========================================

  const performanceData = importedPerformance
    .filter((record) => {
      const yearMatches =
        selectedYears.length === 0 ||
        selectedYears.includes(record.year);

      const periodMatches =
        selectedPeriods.length === 0 ||
        selectedPeriods.includes(record.period);

      return yearMatches && periodMatches;
    })
    .map((record) => ({
      id: record.id,
      year: record.year,
      period: `${record.period} (${record.year})`,
      production: record.production,
      dayAverage: record.dayAverage,
      efficiency: record.efficiency,
      costPerGram: record.costPerGram,
      cash: record.cash,
      absenteeism: record.absenteeism,
    }));

  // ==========================================
  // Reset Filters
  // ==========================================

  function resetFilters() {
    setSelected(null);

    setDesignationId(null);
    setCellId("");
    setKarigerId("");
    setSelectedYears([]);
    setSelectedPeriods([]);
  }

  // ==========================================
  // Render
  // ==========================================

  return (
    <Stack spacing={2} sx={{ width: "100%" }}>

      {/* Page Header */}

      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Button
          component={Link}
          to="/performance"
          size="small"
          startIcon={<ArrowBackOutlinedIcon />}
          sx={{
            textTransform: "none",
            px: 0,
          }}
        >
          Performance Reports
        </Button>

        <Typography
          variant="h6"
          sx={{ fontWeight: 700 }}
        >
          Employee Performance
        </Typography>
      </Stack>

      {/* ======================================
          Filters
      ====================================== */}

      <Paper
        variant="outlined"
        sx={{
          p: 2,
          borderRadius: 2,
        }}
      >
        <Stack spacing={2}>

          {/* Employee Selection */}

          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <Box
              sx={{
                flex: "1 1 320px",
                minWidth: 0,
              }}
            >
              <OutpassEmployeeAutocomplete
                value={selected}
                onChange={(employee) => {
                  setSelected(employee);

                  setKarigerId(
                    employee &&
                      karigers.some(
                        (kariger) =>
                          kariger.id === employee.id,
                      )
                      ? String(employee.id)
                      : "",
                  );
                }}
                disabled={false}
              />
            </Box>

            {selected && (
              <Stack
                direction="row"
                sx={{
                  flex: "1 1 240px",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <Chip
                  size="small"
                  label={selected.employeeCode}
                />

                <Typography
                  variant="body2"
                  sx={{ fontWeight: 600 }}
                >
                  {selected.fullName}
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {selected.departmentName}
                </Typography>
              </Stack>
            )}
          </Stack>

          {/* Filter Grid */}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                sm: "repeat(2, minmax(0, 1fr))",
                md: "repeat(3, minmax(0, 1fr))",
                lg: "repeat(5, minmax(0, 1fr)) auto",
              },
              gap: 1.5,
              alignItems: "start",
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
                const value = event.target.value;

                setKarigerId(value);

                if (!value) {
                  setSelected(null);
                  return;
                }

                const employee = karigers.find(
                  (kariger) =>
                    String(kariger.id) === value,
                );

                if (employee) {
                  const department = cells.find(
                    (cell) =>
                      cell.id === employee.departmentId,
                  );

                  setSelected({
                    id: employee.id,
                    employeeCode: employee.employeeCode,
                    fullName: employee.fullName,
                    departmentName:
                      department?.name ?? "",
                  });
                }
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

            {/* Year - Multi Select */}

            <FormControl fullWidth size="small">
              <InputLabel
                id="performance-year-label"
                shrink
              >
                Year
              </InputLabel>

              <Select<number[]>
                labelId="performance-year-label"
                multiple
                displayEmpty
                value={selectedYears}
                input={
                  <OutlinedInput
                    label="Year"
                    notched
                  />
                }
                onChange={(event) => {
                  const value = event.target.value;

                  const years =
                    typeof value === "string"
                      ? value
                        .split(",")
                        .filter(Boolean)
                        .map(Number)
                      : value;

                  setSelectedYears(years);

                  // Reset period selection when years change.
                  setSelectedPeriods([]);
                }}
                renderValue={(selected) => {
                  if (!selected.length) {
                    return "All Years";
                  }

                  if (selected.length > 2) {
                    return `${selected.length} years selected`;
                  }

                  return [...selected]
                    .sort((a, b) => b - a)
                    .join(", ");
                }}
                MenuProps={{
                  slotProps: {
                    paper: {
                      sx: {
                        maxHeight: 400,
                      },
                    },
                  },
                }}
              >
                {availableYears.map((year) => (
                  <MenuItem
                    key={year}
                    value={year}
                  >
                    <Checkbox
                      checked={selectedYears.includes(year)}
                      size="small"
                    />

                    <ListItemText
                      primary={String(year)}
                    />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Reporting Period - Multi Select with Select All */}

            <FormControl fullWidth size="small">
              <InputLabel
                id="performance-period-label"
                shrink
              >
                Reporting Period
              </InputLabel>

              <Select<string[]>
                labelId="performance-period-label"
                multiple
                displayEmpty
                value={selectedPeriods}
                input={
                  <OutlinedInput
                    label="Reporting Period"
                    notched
                  />
                }
                onChange={(event) => {
                  const values = event.target.value;

                  const selectedValues =
                    typeof values === "string"
                      ? values.split(",")
                      : values;

                  if (
                    selectedValues.includes(
                      "__SELECT_ALL__",
                    )
                  ) {
                    setSelectedPeriods(
                      allPeriodsSelected
                        ? []
                        : [...availablePeriods],
                    );

                    return;
                  }

                  setSelectedPeriods(selectedValues);
                }}
                renderValue={(selected) => {
                  if (
                    selected.length === 0 ||
                    (
                      selected.length ===
                      availablePeriods.length &&
                      availablePeriods.length > 0
                    )
                  ) {
                    return "All Periods";
                  }

                  if (selected.length === 1) {
                    return selected[0];
                  }

                  return `${selected.length} periods selected`;
                }}
                MenuProps={{
                  slotProps: {
                    paper: {
                      sx: {
                        maxHeight: 400,
                      },
                    },
                  },
                }}
              >
                {/* Select All Checkbox */}

                <MenuItem value="__SELECT_ALL__">
                  <Checkbox
                    checked={allPeriodsSelected}
                    indeterminate={somePeriodsSelected}
                    size="small"
                  />

                  <ListItemText
                    primary="Select All"
                    slotProps={{
                      primary: {
                        sx: { fontWeight: 700 },
                      },
                    }}
                  />
                </MenuItem>

                {/* Individual Reporting Periods */}

                {availablePeriods.map((period) => (
                  <MenuItem
                    key={period}
                    value={period}
                  >
                    <Checkbox
                      checked={selectedPeriods.includes(period)}
                      size="small"
                    />

                    <ListItemText primary={period} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Reset */}

            <Button
              variant="outlined"
              size="small"
              startIcon={<RestartAltOutlinedIcon />}
              onClick={resetFilters}
              sx={{
                minHeight: 40,
                textTransform: "none",
                whiteSpace: "nowrap",
              }}
            >
              Reset
            </Button>

          </Box>
        </Stack>
      </Paper>

      {/* ======================================
          Performance Charts
      ====================================== */}

      {!selected ? (

        <Paper
          variant="outlined"
          sx={{
            p: 2,
            borderRadius: 2,
          }}
        >
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center" }}
          >
            <PersonOutlineIcon color="action" />

            <Typography
              variant="body2"
              color="text.secondary"
            >
              Select an employee to view performance graphs.
            </Typography>
          </Stack>
        </Paper>

      ) : (

        <Stack spacing={1.5}>

          {/* Chart Heading */}

          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 1,
            }}
          >
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 700 }}
            >
              Performance Overview
            </Typography>

            <Chip
              size="small"
              color="success"
              variant="outlined"
              label="Imported database records"
            />
          </Stack>

          {/* Loading */}

          {performanceLoading && (
            <Paper
              variant="outlined"
              sx={{ p: 3 }}
            >
              <Typography
                variant="body2"
                color="text.secondary"
              >
                Loading employee performance...
              </Typography>
            </Paper>
          )}

          {/* Error */}

          {performanceError && (
            <Alert severity="error">
              Unable to retrieve employee performance
              records. Please try again.
            </Alert>
          )}

          {/* Empty State */}

          {!performanceLoading &&
            !performanceError &&
            performanceData.length === 0 && (
              <Alert severity="info">
                No imported performance records found
                for this employee and selected reporting
                filters.
              </Alert>
            )}

          {/* Actual Charts */}

          {!performanceLoading &&
            !performanceError &&
            performanceData.length > 0 && (
              <PerformanceChartsGrid
                data={performanceData}
              />
            )}

        </Stack>
      )}

    </Stack>
  );
}
