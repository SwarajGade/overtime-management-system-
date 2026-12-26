
import type { ReactNode } from "react";

import {
  Box,
  TextField,
  MenuItem,
  Button,
  Typography,
} from "@mui/material";

import { useAccess } from "../../../auth/hooks/useAccess";

import { useCalculationDepartments } from
  "../hooks/useCalculationDepartments";

import type {
  OvertimeCalculationSummaryFilters,
  OvertimeCalculationStatus,
} from "../types/overtimeCalculation.types";

import {
  calculationStatuses,
  statusLabel,
} from "../utils/overtimeCalculationUtils";

// =========================================================
// COMPONENT PROPS
// =========================================================

interface Props {
  value: OvertimeCalculationSummaryFilters;
  onChange: (value: OvertimeCalculationSummaryFilters) => void;
}

interface FilterFieldProps {
  label: string;
  id: string;
  children: ReactNode;
}

// =========================================================
// SHARED STYLES
// =========================================================

const inputSx = {
  minWidth: 0,

  "& .MuiInputBase-root": {
    minHeight: 40,
    backgroundColor: "background.paper",
  },
};

const labelSx = {
  display: "block",
  typography: "body2",
  fontWeight: 500,
  color: "text.secondary",
  mb: 0.5,
};

// =========================================================
// REUSABLE FILTER FIELD
// =========================================================

function FilterField({
  label,
  id,
  children,
}: FilterFieldProps) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        component="label"
        id={`${id}-label`}
        htmlFor={id}
        sx={labelSx}
      >
        {label}
      </Typography>

      {children}
    </Box>
  );
}

// =========================================================
// OVERTIME CALCULATION FILTERS
// =========================================================

export default function OvertimeCalculationFilters({
  value,
  onChange,
}: Props) {

  // DEPARTMENT ACCESS

  const access = useAccess();

  const canViewDepartments =
    access.data?.permissions?.includes("DEPARTMENT_VIEW")
    ?? false;

  const departments =
    useCalculationDepartments(canViewDepartments);

  // FILTER CHANGE HANDLER

  const updateFilter = <
    K extends keyof OvertimeCalculationSummaryFilters,
  >(
    key: K,
    filterValue: OvertimeCalculationSummaryFilters[K],
  ) => {
    onChange({
      ...value,
      [key]: filterValue,
    });
  };

  // FILTER LAYOUT

  return (
    <Box
      sx={{
        width: "100%",
        minWidth: 0,
        overflowX: "auto",
        pb: 0.5,
      }}
    >
      <Box
        sx={{
          display: "grid",

          gridTemplateColumns: canViewDepartments
            ? `
                minmax(170px, 1.4fr)
                repeat(2, minmax(140px, 1fr))
                repeat(2, minmax(150px, 1.1fr))
                auto
              `
            : `
                minmax(170px, 1.4fr)
                repeat(2, minmax(140px, 1fr))
                minmax(150px, 1.1fr)
                auto
              `,

          gap: 1.5,
          alignItems: "start",
          minWidth: canViewDepartments ? 900 : 740,
        }}
      >

        {/* EMPLOYEE SEARCH */}

        <FilterField
          label="Employee"
          id="ot-employee-search"
        >
          <TextField
            id="ot-employee-search"
            fullWidth
            size="small"
            placeholder="Name or employee code"
            value={value.search ?? ""}
            sx={inputSx}
            onChange={(event) =>
              updateFilter(
                "search",
                event.target.value || undefined,
              )
            }
          />
        </FilterField>

        {/* FROM DATE */}

        <FilterField
          label="From date"
          id="ot-from-date"
        >
          <TextField
            id="ot-from-date"
            type="date"
            fullWidth
            size="small"
            value={value.fromDate ?? ""}
            sx={inputSx}
            onChange={(event) =>
              updateFilter(
                "fromDate",
                event.target.value || undefined,
              )
            }
          />
        </FilterField>

        {/* TO DATE */}

        <FilterField
          label="To date"
          id="ot-to-date"
        >
          <TextField
            id="ot-to-date"
            type="date"
            fullWidth
            size="small"
            value={value.toDate ?? ""}
            sx={inputSx}
            onChange={(event) =>
              updateFilter(
                "toDate",
                event.target.value || undefined,
              )
            }
          />
        </FilterField>

        {/* DEPARTMENT FILTER */}

        {canViewDepartments && (
          <FilterField
            label="Department"
            id="ot-department"
          >
            <TextField
              id="ot-department"
              select
              fullWidth
              size="small"
              value={value.departmentId ?? ""}
              disabled={departments.isLoading}
              error={departments.isError}
              helperText={
                departments.isError
                  ? "Unable to load departments"
                  : undefined
              }
              slotProps={{
                select: {
                  displayEmpty: true,
                  labelId: "ot-department-label",
                },
              }}
              sx={inputSx}
              onChange={(event) =>
                updateFilter(
                  "departmentId",
                  event.target.value
                    ? Number(event.target.value)
                    : undefined,
                )
              }
            >
              <MenuItem value="">
                All departments
              </MenuItem>

              {departments.data?.map((department) => (
                <MenuItem
                  key={department.id}
                  value={department.id}
                >
                  {department.name}
                  {!department.active ? " (Inactive)" : ""}
                </MenuItem>
              ))}
            </TextField>
          </FilterField>
        )}

        {/* CALCULATION STATUS */}

        <FilterField
          label="Status"
          id="ot-status"
        >
          <TextField
            id="ot-status"
            select
            fullWidth
            size="small"
            value={value.status ?? ""}
            slotProps={{
              select: {
                displayEmpty: true,
                labelId: "ot-status-label",
              },
            }}
            sx={inputSx}
            onChange={(event) =>
              updateFilter(
                "status",
                (event.target.value || undefined) as
                OvertimeCalculationStatus | undefined,
              )
            }
          >
            <MenuItem value="">
              All statuses
            </MenuItem>

            {calculationStatuses.map((status) => (
              <MenuItem key={status} value={status}>
                {statusLabel(status)}
              </MenuItem>
            ))}
          </TextField>
        </FilterField>

        {/* CLEAR FILTERS */}

        <Box>
          <Typography
            aria-hidden="true"
            sx={{
              ...labelSx,
              visibility: "hidden",
            }}
          >
            Actions
          </Typography>

          <Button
            variant="outlined"
            onClick={() => onChange({})}
            sx={{
              minHeight: 40,
              px: 2,
              whiteSpace: "nowrap",
              textTransform: "none",
            }}
          >
            Clear filters
          </Button>
        </Box>

      </Box>
    </Box>
  );
}
