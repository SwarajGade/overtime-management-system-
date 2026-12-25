import {
  Stack,
  TextField,
  MenuItem,
  Button,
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

  onChange: (
    value: OvertimeCalculationSummaryFilters,
  ) => void;
}

// =========================================================
// OVERTIME CALCULATION FILTERS
// =========================================================

export default function OvertimeCalculationFilters({
  value,
  onChange,
}: Props) {

  const access = useAccess();

  const permissions = access.data?.permissions ?? [];

  const canViewDepartments =
    permissions.includes("DEPARTMENT_VIEW");

  const departments =
    useCalculationDepartments(canViewDepartments);

  return (
    <Stack
      direction="row"
      spacing={2}
      useFlexGap
      sx={{
        flexWrap: "wrap",
        alignItems: "center",
      }}
    >

      {/* Employee search */}

      <TextField
        size="small"
        label="Employee search"
        placeholder="Name or employee code"
        value={value.search ?? ""}
        sx={{ minWidth: 220 }}
        onChange={(event) =>
          onChange({
            ...value,
            search: event.target.value || undefined,
          })
        }
      />

      {/* From date */}

      <TextField
        size="small"
        type="date"
        label="From Date"
        slotProps={{
          inputLabel: {
            shrink: true,
          },
        }}
        value={value.fromDate ?? ""}
        onChange={(event) =>
          onChange({
            ...value,
            fromDate: event.target.value || undefined,
          })
        }
      />

      {/* To date */}

      <TextField
        size="small"
        type="date"
        label="To Date"
        slotProps={{
          inputLabel: {
            shrink: true,
          },
        }}
        value={value.toDate ?? ""}
        onChange={(event) =>
          onChange({
            ...value,
            toDate: event.target.value || undefined,
          })
        }
      />

      {/* Department dropdown */}

      {canViewDepartments && (
        <TextField
          select
          size="small"
          label="Department"
          value={value.departmentId ?? ""}
          disabled={departments.isLoading}
          error={departments.isError}
          helperText={
            departments.isError
              ? "Unable to load departments"
              : undefined
          }
          sx={{ minWidth: 200 }}
          onChange={(event) =>
            onChange({
              ...value,
              departmentId: event.target.value
                ? Number(event.target.value)
                : undefined,
            })
          }
        >

          <MenuItem value="">
            All Departments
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
      )}

      {/* Calculation status */}

      <TextField
        select
        size="small"
        label="Status"
        value={value.status ?? ""}
        sx={{ minWidth: 200 }}
        onChange={(event) =>
          onChange({
            ...value,
            status: (
              event.target.value || undefined
            ) as OvertimeCalculationStatus | undefined,
          })
        }
      >

        <MenuItem value="">
          All Statuses
        </MenuItem>

        {calculationStatuses.map((status) => (
          <MenuItem
            key={status}
            value={status}
          >
            {statusLabel(status)}
          </MenuItem>
        ))}

      </TextField>

      {/* Reset filters */}

      <Button
        variant="outlined"
        onClick={() => onChange({})}
      >
        Clear Filters
      </Button>

    </Stack>
  );
}