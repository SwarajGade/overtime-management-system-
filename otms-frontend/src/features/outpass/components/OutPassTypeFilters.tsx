import {
  MenuItem,
  Stack,
  TextField,
} from "@mui/material";

import type {
  PassTypeStatusFilter,
} from "../outpass.types";

import {
  PASS_TYPE_STATUS_OPTIONS,
} from "../outpass.constants";

interface OutpassTypeFiltersProps {
  search: string;
  status: PassTypeStatusFilter;
  onSearchChange: (value: string) => void;
  onStatusChange: (
    value: PassTypeStatusFilter,
  ) => void;
}

export default function OutpassTypeFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
}: OutpassTypeFiltersProps) {

  return (
    <Stack
      direction={{
        xs: "column",
        sm: "row",
      }}
      spacing={2}
    >
      <TextField
        fullWidth
        size="small"
        label="Search pass types"
        placeholder="Search by name or code"
        value={search}
        onChange={(event) =>
          onSearchChange(event.target.value)
        }
      />

      <TextField
        select
        size="small"
        label="Status"
        value={status}
        onChange={(event) =>
          onStatusChange(
            event.target.value as PassTypeStatusFilter,
          )
        }
        sx={{
          minWidth: 180,
        }}
      >
        {PASS_TYPE_STATUS_OPTIONS.map(
          (option) => (
            <MenuItem
              key={option.value}
              value={option.value}
            >
              {option.label}
            </MenuItem>
          ),
        )}
      </TextField>
    </Stack>
  );
}