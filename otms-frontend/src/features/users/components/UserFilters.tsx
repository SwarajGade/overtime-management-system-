import {
  Box,
  Button,
  InputAdornment,
  MenuItem,
  TextField,
} from "@mui/material";

import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";

import type { RoleType } from "../../../types/common.types";

import { ROLE_LABELS } from "../../../config/constants";

interface UserFiltersProps {
  search: string;
  role: RoleType | "";
  status: string;
  onSearchChange: (value: string) => void;
  onRoleChange: (value: RoleType | "") => void;
  onStatusChange: (value: string) => void;
  onReset: () => void;
}

export default function UserFilters({
  search,
  role,
  status,
  onSearchChange,
  onRoleChange,
  onStatusChange,
  onReset,
}: UserFiltersProps) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          sm: "repeat(2, minmax(0, 1fr))",
          lg: "minmax(0, 1fr) 200px 160px 110px",
        },
        gap: 2,
        alignItems: "center",
        width: "100%",
        minWidth: 0,
        mb: 2,
      }}
    >
      {/* Search */}
      <TextField
        fullWidth
        size="small"
        placeholder="Search name, username or email"
        value={search}
        onChange={(event) =>
          onSearchChange(event.target.value)
        }
        sx={{ minWidth: 0 }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchOutlinedIcon fontSize="small" />
              </InputAdornment>
            ),
          },
          htmlInput: {
            "aria-label": "Search users",
          },
        }}
      />

      {/* Role Filter */}
      <TextField
        fullWidth
        select
        size="small"
        label="Role"
        value={role}
        sx={{ minWidth: 0 }}
        onChange={(event) =>
          onRoleChange(event.target.value as RoleType | "")
        }
        slotProps={{
          inputLabel: {
            shrink: true,
          },
          select: {
            displayEmpty: true,
          },
        }}
      >
        <MenuItem value="">All Roles</MenuItem>

        {Object.entries(ROLE_LABELS).map(([value, label]) => (
          <MenuItem key={value} value={value}>
            {label}
          </MenuItem>
        ))}
      </TextField>

      {/* Status Filter */}
      <TextField
        fullWidth
        select
        size="small"
        label="Status"
        value={status}
        sx={{ minWidth: 0 }}
        onChange={(event) =>
          onStatusChange(event.target.value)
        }
        slotProps={{
          inputLabel: {
            shrink: true,
          },
          select: {
            displayEmpty: true,
          },
        }}
      >
        <MenuItem value="">All Statuses</MenuItem>
        <MenuItem value="active">Active</MenuItem>
        <MenuItem value="inactive">Inactive</MenuItem>
      </TextField>

      {/* Reset */}
      <Button
        fullWidth
        variant="outlined"
        startIcon={<RestartAltOutlinedIcon />}
        onClick={onReset}
        sx={{
          height: 40,
          minWidth: 0,
          whiteSpace: "nowrap",
          textTransform: "none",
        }}
      >
        Reset
      </Button>
    </Box>
  );
}