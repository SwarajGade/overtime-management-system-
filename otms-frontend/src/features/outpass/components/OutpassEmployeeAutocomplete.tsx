
import { useState } from "react";

import {
  Autocomplete,
  Box,
  CircularProgress,
  TextField,
  Typography,
} from "@mui/material";

import { useQuery } from "@tanstack/react-query";

import {
  flowApi,
  type OutpassEmployee,
} from "../flowApi";

import { useDebounce } from "../../../hooks/useDebounce";
import { getErrorMessage } from "../../../utils/errorUtils";

interface OutpassEmployeeAutocompleteProps {
  value: OutpassEmployee | null;
  onChange: (employee: OutpassEmployee | null) => void;
  disabled?: boolean;
}

const MIN_SEARCH_LENGTH = 2;
const SEARCH_DELAY_MS = 300;

function getEmployeeLabel(
  employee: OutpassEmployee,
): string {
  return `${employee.employeeCode} — ${employee.fullName}`;
}

export default function OutpassEmployeeAutocomplete({
  value,
  onChange,
  disabled = false,
}: OutpassEmployeeAutocompleteProps) {
  const [search, setSearch] = useState("");

  const searchTerm = search.trim();

  const debouncedSearch = useDebounce(
    searchTerm,
    SEARCH_DELAY_MS,
  );

  const canSearch =
    !disabled &&
    value === null &&
    searchTerm.length >= MIN_SEARCH_LENGTH;

  const employees = useQuery({
    queryKey: [
      "outpass",
      "employees",
      debouncedSearch,
    ],

    queryFn: () =>
      flowApi.employees(debouncedSearch),

    enabled:
      canSearch &&
      debouncedSearch.length >= MIN_SEARCH_LENGTH &&
      searchTerm === debouncedSearch,
  });

  const isSearching =
    canSearch &&
    (
      searchTerm !== debouncedSearch ||
      employees.isFetching
    );

  const hasError =
    canSearch &&
    !isSearching &&
    employees.isError;

  const options: OutpassEmployee[] = value
    ? [value]
    : canSearch && !isSearching && !hasError
      ? employees.data ?? []
      : [];

  function getNoOptionsText(): string {
    if (searchTerm.length < MIN_SEARCH_LENGTH) {
      return `Enter at least ${MIN_SEARCH_LENGTH} characters`;
    }

    if (hasError) {
      return "Unable to retrieve employees";
    }

    return "No employees found";
  }

  return (
    <Autocomplete<OutpassEmployee>
      fullWidth
      disabled={disabled}
      value={value}
      options={options}
      loading={isSearching}
      loadingText="Searching employees..."
      noOptionsText={getNoOptionsText()}
      openOnFocus
      clearOnBlur={false}

      inputValue={
        value ? getEmployeeLabel(value) : search
      }

      getOptionLabel={getEmployeeLabel}

      isOptionEqualToValue={(option, selected) =>
        option.id === selected.id
      }

      filterOptions={items => items}

      onInputChange={(_, inputValue, reason) => {
        if (reason === "input") {
          setSearch(inputValue);

          if (value !== null) {
            onChange(null);
          }
        }

        if (reason === "clear") {
          setSearch("");
        }
      }}

      onChange={(_, employee) => {
        onChange(employee);
        setSearch("");
      }}

      renderOption={(props, employee) => {
        const { key, ...optionProps } = props;

        return (
          <Box
            component="li"
            key={key}
            {...optionProps}
          >
            <Box
              sx={{
                width: "100%",
                py: 0.5,
                minWidth: 0,
              }}
            >
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  overflowWrap: "anywhere",
                }}
              >
                {getEmployeeLabel(employee)}
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  display: "block",
                  mt: 0.25,
                }}
              >
                {employee.departmentName}
              </Typography>
            </Box>
          </Box>
        );
      }}

      renderInput={params => (
        <TextField
          {...params}
          required
          label="Employee"
          placeholder="Search by employee code or name"
          error={hasError}

          helperText={
            hasError
              ? getErrorMessage(employees.error)
              : value?.departmentName ??
                "Enter employee code or name"
          }

          slotProps={{
            ...params.slotProps,

            input: {
              ...params.slotProps.input,

              endAdornment: (
                <>
                  {isSearching && (
                    <CircularProgress
                      color="inherit"
                      size={18}
                    />
                  )}

                  {params.slotProps.input.endAdornment}
                </>
              ),
            },
          }}
        />
      )}
    />
  );
}
