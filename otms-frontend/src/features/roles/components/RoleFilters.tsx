import {
    Box,
    Button,
    InputAdornment,
    MenuItem,
    Paper,
    TextField,
} from "@mui/material";

import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import RestartAltOutlinedIcon from "@mui/icons-material/RestartAltOutlined";

import type {
    RoleFilter,
    RoleStatusFilter,
} from "../types/role.types";

interface Props {
    filter: RoleFilter;
    onChange: (filter: RoleFilter) => void;
}

export default function RoleFilters({
    filter,
    onChange,
}: Props) {

    const resetFilters = () => {
        onChange({
            search: "",
            status: "ALL",
        });
    };

    return (
        <Paper
            variant="outlined"
            sx={{ p: 2 }}
        >
            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "minmax(0, 1fr)",
                        md: "minmax(0, 1fr) 200px 110px",
                    },
                    gap: 2,
                    alignItems: "center",
                    width: "100%",
                }}
            >
                {/* Search */}
                <TextField
                    fullWidth
                    size="small"
                    placeholder="Search by role name or code"
                    value={filter.search}
                    onChange={(event) =>
                        onChange({
                            ...filter,
                            search: event.target.value,
                        })
                    }
                    sx={{
                        minWidth: 0,
                    }}
                    slotProps={{
                        input: {
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchOutlinedIcon
                                        fontSize="small"
                                    />
                                </InputAdornment>
                            ),
                        },
                        htmlInput: {
                            "aria-label": "Search roles",
                        },
                    }}
                />

                {/* Status */}
                <TextField
                    fullWidth
                    select
                    size="small"
                    label="Status"
                    value={filter.status}
                    onChange={(event) =>
                        onChange({
                            ...filter,
                            status: event.target.value as RoleStatusFilter,
                        })
                    }
                >
                    <MenuItem value="ALL">
                        All Statuses
                    </MenuItem>

                    <MenuItem value="ACTIVE">
                        Active
                    </MenuItem>

                    <MenuItem value="INACTIVE">
                        Inactive
                    </MenuItem>
                </TextField>

                {/* Reset */}
                <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<RestartAltOutlinedIcon />}
                    onClick={resetFilters}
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
        </Paper>
    );
}