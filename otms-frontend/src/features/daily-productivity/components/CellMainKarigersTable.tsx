import {
    Box,
    Chip,
    Paper,
    Stack,
    Typography,
} from "@mui/material";

import {
    DataGrid,
    type GridColDef,
} from "@mui/x-data-grid";

import type {
    DailyProductivityRow,
} from "../types/dailyProductivity.types";

interface CellMainKarigersTableProps {
    rows: DailyProductivityRow[];
    loading: boolean;
    cellName: string;
}

const columns: GridColDef<DailyProductivityRow>[] = [
    {
        field: "employeeCode",
        headerName: "Punch No.",
        width: 130,
    },
    {
        field: "fullName",
        headerName: "Employee Name",
        minWidth: 200,
        flex: 1,
    },
    {
        field: "departmentName",
        headerName: "Cell",
        width: 100,
    },
    {
        field: "workType",
        headerName: "Work Type",
        minWidth: 140,
        flex: 1,
    },
    {
        field: "mainKariger",
        headerName: "Employee Type",
        width: 160,
        sortable: false,
        filterable: false,
        renderCell: () => (
            <Chip
                label="Main Kariger"
                size="small"
                color="primary"
                variant="outlined"
            />
        ),
    },
    {
        field: "active",
        headerName: "Status",
        width: 110,
        sortable: false,
        filterable: false,
        renderCell: () => (
            <Chip
                label="Active"
                color="success"
                size="small"
                variant="outlined"
            />
        ),
    },

    // New: Total Main Kariger + Sub Karigers
    {
        field: "karigerCount",
        headerName: "Kariger Count",
        type: "number",
        width: 140,
        headerAlign: "center",
        align: "center",
    },

    // New: Combined attendance days
    {
        field: "presentDays",
        headerName: "Present Days",
        type: "number",
        width: 140,
        headerAlign: "center",
        align: "center",
    },
];

export default function CellMainKarigersTable({
    rows,
    loading,
    cellName,
}: CellMainKarigersTableProps) {
    return (
        <Paper
            variant="outlined"
            sx={{
                borderRadius: 2,
                overflow: "hidden",
            }}
        >
            <Stack
                direction="row"
                spacing={2}
                sx={{
                    px: 2.5,
                    py: 2,
                    alignItems: "center",
                    justifyContent: "space-between",
                }}
            >
                <Typography
                    variant="h6"
                    sx={{
                        fontWeight: 600,
                    }}
                >
                    Main Karigers — Cell {cellName}
                </Typography>

                <Chip
                    label={`${rows.length} Employees`}
                    size="small"
                    color="primary"
                    variant="outlined"
                />
            </Stack>

            <Box sx={{ minHeight: 280 }}>
                <DataGrid
                    rows={rows}
                    columns={columns}
                    getRowId={(row) => row.mainKarigerId}
                    loading={loading}
                    disableRowSelectionOnClick
                    autoHeight
                    rowHeight={48}
                    columnHeaderHeight={48}
                    pageSizeOptions={[10, 25, 50, 100]}
                    initialState={{
                        pagination: {
                            paginationModel: {
                                page: 0,
                                pageSize: 25,
                            },
                        },
                    }}
                    localeText={{
                        noRowsLabel:
                            "No active Main Karigers found in this cell",
                    }}
                    sx={{
                        border: 0,
                        "& .MuiDataGrid-cell": {
                            fontSize: "0.875rem",
                        },
                        "& .MuiDataGrid-columnHeaderTitle": {
                            fontWeight: 600,
                        },
                    }}
                />
            </Box>
        </Paper>
    );
}