
import { useState } from "react";

import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    Paper,
    Stack,
    Switch,
    TextField,
    Typography,
} from "@mui/material";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import SettingsSuggestRoundedIcon from "@mui/icons-material/SettingsSuggestRounded";
import WorkspacesRoundedIcon from "@mui/icons-material/WorkspacesRounded";

import {
    DataGrid,
    type GridColDef,
} from "@mui/x-data-grid";

import { getErrorMessage } from "../../../utils/errorUtils";

import {
    useCreateProductivityWorkType,
    useProductivityWorkTypes,
    useUpdateProductivityWorkType,
} from "../hooks/useProductivityWorkTypes";

import type {
    CreateProductivityWorkTypeRequest,
    ProductivityWorkType,
} from "../types/productivityWorkType.types";

// ======================================================
// TYPES
// ======================================================

interface WorkTypeForm {
    name: string;
    target: string;
    active: boolean;
}

const EMPTY_FORM: WorkTypeForm = {
    name: "",
    target: "",
    active: true,
};

// ======================================================
// THEME
// ======================================================

const panelSx = {
    width: "100%",
    minWidth: 0,
    overflow: "hidden",
    color: "#f5f8ff",
    background:
        "linear-gradient(145deg, #0b2450 0%, #071a3c 55%, #04132f 100%)",
    border: "1px solid rgba(42, 155, 255, 0.85)",
    borderRadius: "15px",
    boxShadow: `
    0 0 8px rgba(0, 145, 255, 0.22),
    0 0 22px rgba(0, 115, 255, 0.15),
    inset 0 0 18px rgba(25, 115, 255, 0.07)
  `,
};

const fieldSx = {
    "& .MuiInputLabel-root": {
        color: "#a9c8ef",
    },

    "& .MuiInputLabel-root.Mui-focused": {
        color: "#65caff",
    },

    "& .MuiOutlinedInput-root": {
        color: "#f5f8ff",
        background: "rgba(3, 17, 43, 0.75)",
        borderRadius: "9px",

        "& fieldset": {
            borderColor: "rgba(75, 155, 230, 0.55)",
        },

        "&:hover fieldset": {
            borderColor: "#38baff",
        },

        "&.Mui-focused fieldset": {
            borderColor: "#35caff",
            borderWidth: "1.5px",
            boxShadow: "0 0 9px rgba(53, 202, 255, 0.16)",
        },
    },

    "& .MuiFormHelperText-root": {
        color: "#9ab9df",
    },
};

// ======================================================
// MAIN PAGE
// ======================================================

export default function WorkTypeManagementPage() {
    const workTypesQuery = useProductivityWorkTypes();

    const createMutation = useCreateProductivityWorkType();

    const updateMutation = useUpdateProductivityWorkType();

    const [selectedWorkType, setSelectedWorkType] =
        useState<ProductivityWorkType | null>(null);

    const [dialogOpen, setDialogOpen] = useState(false);

    const [form, setForm] = useState<WorkTypeForm>(EMPTY_FORM);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");

    const saving =
        createMutation.isPending || updateMutation.isPending;

    const workTypes = workTypesQuery.data ?? [];

    const activeCount = workTypes.filter(
        (item) => item.active,
    ).length;

    // ====================================================
    // CREATE
    // ====================================================

    const handleCreate = () => {
        setSelectedWorkType(null);
        setForm({ ...EMPTY_FORM });
        setError("");
        setSuccess("");
        setDialogOpen(true);
    };

    // ====================================================
    // EDIT
    // ====================================================

    const handleEdit = (workType: ProductivityWorkType) => {
        setSelectedWorkType(workType);

        setForm({
            name: workType.name,
            target: String(workType.target),
            active: workType.active,
        });

        setError("");
        setSuccess("");
        setDialogOpen(true);
    };

    // ====================================================
    // CLOSE DIALOG
    // ====================================================

    const handleClose = () => {
        if (saving) return;

        setDialogOpen(false);
        setError("");
    };

    // ====================================================
    // SAVE
    // ====================================================

    const handleSave = async () => {
        if (saving) return;

        setError("");
        setSuccess("");

        const name = form.name.trim();
        const targetText = form.target.trim();

        if (!name) {
            setError("Work name is required.");
            return;
        }

        if (name.length > 100) {
            setError("Work name cannot exceed 100 characters.");
            return;
        }

        if (!/^\d{1,9}(\.\d{1,3})?$/.test(targetText)) {
            setError(
                "Enter a valid target with up to 3 decimal places.",
            );
            return;
        }

        const target = Number(targetText);

        if (!Number.isFinite(target) || target <= 0) {
            setError("Target must be greater than zero.");
            return;
        }

        const request: CreateProductivityWorkTypeRequest = {
            name,
            target,
            active: form.active,
        };

        try {
            if (selectedWorkType) {
                await updateMutation.mutateAsync({
                    id: selectedWorkType.id,
                    request: {
                        ...request,
                        version: selectedWorkType.version,
                    },
                });

                setSuccess("Work type updated successfully.");
            } else {
                await createMutation.mutateAsync(request);

                setSuccess("Work type created successfully.");
            }

            setDialogOpen(false);
        } catch (exception) {
            setError(getErrorMessage(exception));
        }
    };

    // ====================================================
    // TABLE COLUMNS
    // ====================================================

    const columns: GridColDef<ProductivityWorkType>[] = [
        {
            field: "name",
            headerName: "WORK NAME",
            minWidth: 220,
            flex: 1,
            sortable: true,

            renderCell: ({ row }) => (
                <Stack
                    direction="row"
                    spacing={1.25}
                    sx={{
                        alignItems: "center",
                        height: "100%",
                        minWidth: 0,
                    }}
                >
                    <Box
                        sx={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            bgcolor: "#39d4ff",
                            boxShadow:
                                "0 0 7px rgba(57, 212, 255, 0.95), 0 0 13px rgba(57, 212, 255, 0.45)",
                            flexShrink: 0,
                        }}
                    />

                    <Typography
                        noWrap
                        title={row.name}
                        sx={{
                            color: "#f0f7ff",
                            fontSize: 13.5,
                            fontWeight: 800,
                            textTransform: "capitalize",
                        }}
                    >
                        {row.name}
                    </Typography>
                </Stack>
            ),
        },

        {
            field: "target",
            headerName: "TARGET",
            width: 170,
            align: "center",
            headerAlign: "center",
            type: "number",

            renderCell: ({ row }) => (
                <Box
                    sx={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <Typography
                        sx={{
                            color: "#ffe16b",
                            fontWeight: 900,
                            fontSize: 15,
                            textShadow:
                                "0 0 8px rgba(255, 205, 55, 0.35)",
                            fontVariantNumeric: "tabular-nums",
                        }}
                    >
                        {Number(row.target).toLocaleString("en-IN", {
                            maximumFractionDigits: 3,
                        })}
                    </Typography>
                </Box>
            ),
        },

        {
            field: "active",
            headerName: "STATUS",
            width: 150,
            align: "center",
            headerAlign: "center",
            sortable: true,

            renderCell: ({ row }) => (
                <Box
                    sx={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <Chip
                        label={row.active ? "ACTIVE" : "INACTIVE"}
                        size="small"
                        icon={
                            <Box
                                component="span"
                                sx={{
                                    width: 7,
                                    height: 7,
                                    borderRadius: "50%",
                                    bgcolor: row.active
                                        ? "#42ed87"
                                        : "#a1afc4",
                                    ml: 0.7,
                                    boxShadow: row.active
                                        ? "0 0 7px rgba(66, 237, 135, 0.8)"
                                        : "none",
                                }}
                            />
                        }
                        sx={{
                            height: 27,
                            minWidth: 88,
                            fontSize: 10.5,
                            fontWeight: 900,
                            letterSpacing: 0.5,
                            color: row.active ? "#70f5a6" : "#b6c3d5",
                            background: row.active
                                ? "rgba(25, 190, 100, 0.13)"
                                : "rgba(150, 165, 185, 0.10)",
                            border: row.active
                                ? "1px solid rgba(65, 235, 135, 0.7)"
                                : "1px solid rgba(160, 175, 195, 0.4)",
                            boxShadow: row.active
                                ? "0 0 9px rgba(40, 220, 125, 0.12)"
                                : "none",

                            "& .MuiChip-icon": {
                                mr: -0.5,
                            },
                        }}
                    />
                </Box>
            ),
        },

        {
            field: "actions",
            headerName: "ACTIONS",
            width: 145,
            sortable: false,
            filterable: false,
            align: "center",
            headerAlign: "center",

            renderCell: ({ row }) => (
                <Box
                    sx={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <Button
                        size="small"
                        startIcon={<EditRoundedIcon />}
                        onClick={() => handleEdit(row)}
                        sx={{
                            color: "#65caff",
                            fontSize: 12,
                            fontWeight: 800,
                            textTransform: "none",
                            px: 1.5,
                            borderRadius: "8px",
                            transition: "all 160ms ease",

                            "& .MuiButton-startIcon": {
                                mr: 0.6,
                            },

                            "&:hover": {
                                color: "#ffe16b",
                                background: "rgba(45, 160, 255, 0.15)",
                                boxShadow:
                                    "0 0 10px rgba(45, 160, 255, 0.12)",
                            },
                        }}
                    >
                        Edit
                    </Button>
                </Box>
            ),
        },
    ];

    // ====================================================
    // RENDER
    // ====================================================

    return (
        <Box
            sx={{
                width: "100%",
                minWidth: 0,
                boxSizing: "border-box",
                color: "#f5f8ff",
            }}
        >
            {/* PAGE HEADER */}

            <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                sx={{
                    alignItems: {
                        xs: "stretch",
                        sm: "center",
                    },
                    justifyContent: "space-between",
                    mb: 2,
                }}
            >
                <Stack
                    direction="row"
                    spacing={1.25}
                    sx={{
                        alignItems: "center",
                        minWidth: 0,
                    }}
                >
                    <Box
                        sx={{
                            width: 44,
                            height: 44,
                            borderRadius: "12px",
                            display: "grid",
                            placeItems: "center",
                            color: "#ffe16b",
                            background:
                                "linear-gradient(145deg, rgba(255,210,70,.22), rgba(10,55,110,.65))",
                            border: "1px solid rgba(255,210,70,.65)",
                            boxShadow:
                                "0 0 14px rgba(255,190,45,.18), inset 0 0 10px rgba(255,210,70,.08)",
                            flexShrink: 0,
                        }}
                    >
                        <SettingsSuggestRoundedIcon
                            sx={{ fontSize: 25 }}
                        />
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                        <Typography
                            sx={{
                                color: "#f5f8ff",
                                fontSize: {
                                    xs: 19,
                                    md: 23,
                                },
                                fontWeight: 900,
                                letterSpacing: "-0.45px",
                                lineHeight: 1.2,
                                textShadow:
                                    "0 0 12px rgba(80, 170, 255, 0.12)",
                            }}
                        >
                            Work Type Configuration
                        </Typography>

                        <Typography
                            sx={{
                                mt: 0.4,
                                color: "#9fc6f3",
                                fontSize: 11.5,
                            }}
                        >
                            Manage production work names, targets and availability.
                        </Typography>
                    </Box>
                </Stack>

                <Button
                    variant="contained"
                    startIcon={<AddRoundedIcon />}
                    onClick={handleCreate}
                    sx={{
                        alignSelf: {
                            xs: "flex-start",
                            sm: "center",
                        },
                        minHeight: 41,
                        px: 2.2,
                        borderRadius: "10px",
                        color: "#ffffff",
                        fontSize: 12,
                        fontWeight: 900,
                        textTransform: "none",
                        background:
                            "linear-gradient(110deg, #0879ed 0%, #1760df 55%, #254ed0 100%)",
                        border: "1px solid rgba(100,195,255,.85)",
                        boxShadow:
                            "0 0 12px rgba(0,125,255,.35), inset 0 1px 0 rgba(255,255,255,.18)",
                        transition: "all 160ms ease",

                        "&:hover": {
                            background:
                                "linear-gradient(110deg, #1697ff 0%, #176eea 55%, #315be0 100%)",
                            boxShadow: "0 0 19px rgba(0,145,255,.5)",
                            transform: "translateY(-1px)",
                        },
                    }}
                >
                    Add Work Type
                </Button>
            </Stack>

            {/* SUCCESS MESSAGE */}

            {success && (
                <Alert
                    severity="success"
                    onClose={() => setSuccess("")}
                    sx={{ mb: 1.5 }}
                >
                    {success}
                </Alert>
            )}

            {/* QUERY ERROR */}

            {workTypesQuery.isError && (
                <Alert
                    severity="error"
                    sx={{ mb: 1.5 }}
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            onClick={() => void workTypesQuery.refetch()}
                        >
                            Retry
                        </Button>
                    }
                >
                    {getErrorMessage(workTypesQuery.error)}
                </Alert>
            )}

            {/* WORK TYPE SUMMARY */}

            <Stack
                direction="row"
                spacing={1}
                sx={{
                    mb: 1.5,
                    flexWrap: "wrap",
                    rowGap: 1,
                }}
            >
                <Chip
                    icon={<WorkspacesRoundedIcon />}
                    label={`${workTypes.length} Total Work Types`}
                    sx={{
                        height: 32,
                        color: "#c4edff",
                        bgcolor: "rgba(20, 130, 220, 0.15)",
                        border: "1px solid rgba(55, 170, 255, 0.48)",
                        fontWeight: 800,
                        fontSize: 11,
                        boxShadow:
                            "0 0 9px rgba(30, 150, 255, 0.10)",

                        "& .MuiChip-icon": {
                            color: "#63d4ff",
                        },
                    }}
                />

                <Chip
                    icon={
                        <Box
                            component="span"
                            sx={{
                                width: 7,
                                height: 7,
                                borderRadius: "50%",
                                bgcolor: "#42ed87",
                                boxShadow: "0 0 7px rgba(66,237,135,.8)",
                            }}
                        />
                    }
                    label={`${activeCount} Active`}
                    sx={{
                        height: 32,
                        color: "#73f5a4",
                        bgcolor: "rgba(30, 190, 100, 0.12)",
                        border: "1px solid rgba(65, 230, 130, 0.45)",
                        fontWeight: 800,
                        fontSize: 11,
                    }}
                />
            </Stack>

            {/* WORK TYPES TABLE */}

            <Paper
                elevation={0}
                sx={{
                    ...panelSx,
                }}
            >
                {/* TABLE TITLE BAR */}

                <Box
                    sx={{
                        px: 2,
                        py: 1.4,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                        borderBottom:
                            "1px solid rgba(65, 155, 235, 0.38)",
                        background:
                            "linear-gradient(90deg, rgba(20,75,140,.48), rgba(5,25,60,.18))",
                    }}
                >
                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center" }}
                    >
                        <WorkspacesRoundedIcon
                            sx={{
                                color: "#ffdf55",
                                fontSize: 21,
                                filter:
                                    "drop-shadow(0 0 6px rgba(255,210,65,.55))",
                            }}
                        />

                        <Typography
                            sx={{
                                fontWeight: 900,
                                fontSize: 14,
                                color: "#f4f8ff",
                            }}
                        >
                            Configured Work Types
                        </Typography>
                    </Stack>

                    <Typography
                        sx={{
                            color: "#9bc8f5",
                            fontSize: 10.5,
                            whiteSpace: "nowrap",
                        }}
                    >
                        Production targets
                    </Typography>
                </Box>

                {/* DATA GRID */}

                <DataGrid
                    rows={workTypes}
                    columns={columns}
                    loading={workTypesQuery.isPending}
                    disableRowSelectionOnClick
                    autoHeight
                    rowHeight={60}
                    columnHeaderHeight={48}
                    pageSizeOptions={[10, 25, 50]}
                    initialState={{
                        pagination: {
                            paginationModel: {
                                page: 0,
                                pageSize: 10,
                            },
                        },
                    }}
                    localeText={{
                        noRowsLabel: "No work types configured",
                    }}
                    sx={{
                        border: 0,
                        color: "#f5f8ff",
                        background: "transparent",

                        "& .MuiDataGrid-main": {
                            border: 0,
                        },

                        // HEADER

                        "& .MuiDataGrid-columnHeaders": {
                            background:
                                "linear-gradient(180deg, #164b89 0%, #0b2e60 100%)",
                            borderBottom:
                                "1px solid rgba(65, 190, 255, 0.75)",
                            minHeight: "48px !important",
                            maxHeight: "48px !important",
                        },

                        "& .MuiDataGrid-columnHeader": {
                            background: "transparent",
                            color: "#e2f3ff",
                            outline: "none",
                            borderRight:
                                "1px solid rgba(95, 170, 235, 0.18)",
                        },

                        "& .MuiDataGrid-columnHeaderTitle": {
                            fontSize: 11,
                            fontWeight: 900,
                            letterSpacing: 0.7,
                        },

                        // CELLS

                        "& .MuiDataGrid-cell": {
                            display: "flex",
                            alignItems: "center",
                            borderBottom:
                                "1px solid rgba(75, 160, 235, 0.24)",
                            color: "#f1f7ff",
                            fontSize: 13,
                            outline: "none",
                            py: 0,
                        },

                        // ROWS

                        "& .MuiDataGrid-row": {
                            background: "rgba(7, 29, 65, 0.85)",
                            transition: "background 160ms ease",

                            "&:hover": {
                                background: "rgba(18, 100, 175, 0.28)",
                            },
                        },

                        "& .MuiDataGrid-row:nth-of-type(even)": {
                            background: "rgba(17, 53, 100, 0.55)",

                            "&:hover": {
                                background: "rgba(18, 100, 175, 0.28)",
                            },
                        },

                        // FOOTER

                        "& .MuiDataGrid-footerContainer": {
                            minHeight: 50,
                            color: "#d4eaff",
                            borderTop:
                                "1px solid rgba(65, 155, 235, 0.4)",
                            background:
                                "linear-gradient(90deg, #071a3c, #0b2852)",
                        },

                        "& .MuiTablePagination-root": {
                            color: "#c6dcf8",
                            fontSize: 12,
                        },

                        "& .MuiTablePagination-selectIcon, & .MuiDataGrid-iconButtonContainer":
                        {
                            color: "#70caff",
                        },

                        "& .MuiDataGrid-sortIcon": {
                            color: "#70caff",
                        },

                        // LOADING AND EMPTY STATE

                        "& .MuiDataGrid-overlay": {
                            background: "rgba(5, 20, 48, 0.92)",
                            color: "#cde7ff",
                        },

                        "& .MuiCircularProgress-root": {
                            color: "#35caff",
                        },

                        // SCROLLBAR

                        "& .MuiDataGrid-scrollbar": {
                            scrollbarColor: "#2867a5 #071a3c",
                        },

                        // REMOVE DEFAULT FOCUS OUTLINE

                        "& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within, & .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-columnHeader:focus-within":
                        {
                            outline: "none",
                        },
                    }}
                />
            </Paper>

            {/* ADD / EDIT DIALOG */}

            <Dialog
                open={dialogOpen}
                onClose={handleClose}
                fullWidth
                maxWidth="sm"
                sx={{
                    "& .MuiDialog-paper": {
                        background:
                            "linear-gradient(145deg, #0d2b59 0%, #071a3c 58%, #04132e 100%)",
                        color: "#f5f8ff",
                        border:
                            "1px solid rgba(55, 165, 255, 0.8)",
                        borderRadius: "16px",
                        boxShadow: `
              0 0 28px rgba(0, 125, 255, 0.25),
              inset 0 0 20px rgba(25, 115, 255, 0.08)
            `,
                        overflow: "hidden",
                    },
                }}
            >
                <DialogTitle
                    sx={{
                        px: 2.5,
                        py: 2,
                        background:
                            "linear-gradient(90deg, rgba(20, 80, 150, 0.45), rgba(5, 25, 60, 0.15))",
                        borderBottom:
                            "1px solid rgba(65, 155, 235, 0.28)",
                    }}
                >
                    <Stack
                        direction="row"
                        spacing={1.25}
                        sx={{ alignItems: "center" }}
                    >
                        <Box
                            sx={{
                                width: 39,
                                height: 39,
                                borderRadius: "10px",
                                display: "grid",
                                placeItems: "center",
                                color: "#ffe16b",
                                bgcolor: "rgba(255, 205, 60, 0.12)",
                                border:
                                    "1px solid rgba(255, 210, 75, 0.45)",
                                boxShadow:
                                    "0 0 10px rgba(255, 195, 50, 0.12)",
                            }}
                        >
                            {selectedWorkType ? (
                                <EditRoundedIcon />
                            ) : (
                                <AddRoundedIcon />
                            )}
                        </Box>

                        <Box>
                            <Typography
                                sx={{
                                    fontSize: 16,
                                    fontWeight: 900,
                                    color: "#ffffff",
                                }}
                            >
                                {selectedWorkType
                                    ? "Edit Work Type"
                                    : "Add Work Type"}
                            </Typography>

                            <Typography
                                sx={{
                                    fontSize: 11,
                                    color: "#9fc5ed",
                                    mt: 0.25,
                                }}
                            >
                                Configure the production work name and target.
                            </Typography>
                        </Box>
                    </Stack>
                </DialogTitle>

                <DialogContent
                    sx={{
                        px: 2.5,
                        py: 2.5,
                    }}
                >
                    <Stack spacing={2}>
                        {error && (
                            <Alert
                                severity="error"
                                onClose={() => setError("")}
                            >
                                {error}
                            </Alert>
                        )}

                        <Box
                            sx={{
                                p: 2,
                                borderRadius: "11px",
                                border:
                                    "1px solid rgba(55, 145, 225, 0.45)",
                                background: "rgba(13, 47, 91, 0.45)",
                            }}
                        >
                            <Typography
                                sx={{
                                    mb: 1.75,
                                    fontSize: 11,
                                    fontWeight: 900,
                                    color: "#ffdf65",
                                    textTransform: "uppercase",
                                    letterSpacing: 0.5,
                                }}
                            >
                                Work Type Details
                            </Typography>

                            <Stack spacing={2}>
                                <TextField
                                    label="Work Name"
                                    placeholder="Enter work name"
                                    value={form.name}
                                    disabled={saving}
                                    required
                                    fullWidth
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            name: event.target.value,
                                        }))
                                    }
                                    slotProps={{
                                        htmlInput: {
                                            maxLength: 100,
                                        },
                                    }}
                                    sx={fieldSx}
                                />

                                <TextField
                                    label="Production Target"
                                    placeholder="Enter target quantity"
                                    type="number"
                                    value={form.target}
                                    disabled={saving}
                                    required
                                    fullWidth
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            target: event.target.value,
                                        }))
                                    }
                                    slotProps={{
                                        htmlInput: {
                                            min: 0.001,
                                            step: 0.001,
                                        },
                                    }}
                                    sx={fieldSx}
                                />

                                <Box
                                    sx={{
                                        px: 1.5,
                                        py: 1,
                                        borderRadius: "9px",
                                        border:
                                            "1px solid rgba(65, 155, 235, 0.32)",
                                        background: "rgba(3, 17, 43, 0.45)",
                                    }}
                                >
                                    <FormControlLabel
                                        label={
                                            <Box>
                                                <Typography
                                                    sx={{
                                                        fontSize: 12,
                                                        fontWeight: 800,
                                                        color: "#edf6ff",
                                                    }}
                                                >
                                                    Work Type Active
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        fontSize: 10.5,
                                                        color: "#91b7e7",
                                                    }}
                                                >
                                                    Allow this work type in production entry.
                                                </Typography>
                                            </Box>
                                        }
                                        control={
                                            <Switch
                                                checked={form.active}
                                                disabled={saving}
                                                onChange={(event) =>
                                                    setForm((previous) => ({
                                                        ...previous,
                                                        active: event.target.checked,
                                                    }))
                                                }
                                                sx={{
                                                    mr: 1,

                                                    "& .MuiSwitch-switchBase.Mui-checked": {
                                                        color: "#4ee889",
                                                    },

                                                    "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track":
                                                    {
                                                        backgroundColor: "#24bd6b",
                                                        opacity: 1,
                                                    },

                                                    "& .MuiSwitch-track": {
                                                        backgroundColor: "#526985",
                                                    },
                                                }}
                                            />
                                        }
                                        sx={{
                                            m: 0,
                                            width: "100%",
                                            justifyContent: "space-between",
                                            flexDirection: "row-reverse",
                                        }}
                                    />
                                </Box>
                            </Stack>
                        </Box>
                    </Stack>
                </DialogContent>

                <DialogActions
                    sx={{
                        px: 2.5,
                        py: 1.75,
                        gap: 1,
                        borderTop:
                            "1px solid rgba(65, 155, 235, 0.25)",
                        background: "rgba(3, 17, 43, 0.45)",
                    }}
                >
                    <Button
                        disabled={saving}
                        onClick={handleClose}
                        sx={{
                            color: "#c5d9f3",
                            border:
                                "1px solid rgba(120, 165, 210, 0.4)",
                            borderRadius: "9px",
                            px: 2,
                            textTransform: "none",
                            fontWeight: 800,

                            "&:hover": {
                                background: "rgba(100, 150, 210, 0.12)",
                                borderColor: "#75baff",
                            },
                        }}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        disabled={saving}
                        onClick={() => void handleSave()}
                        startIcon={
                            saving ? (
                                <CircularProgress size={15} color="inherit" />
                            ) : selectedWorkType ? (
                                <EditRoundedIcon />
                            ) : (
                                <AddRoundedIcon />
                            )
                        }
                        sx={{
                            minWidth: 120,
                            color: "#ffffff",
                            borderRadius: "9px",
                            px: 2,
                            textTransform: "none",
                            fontWeight: 900,
                            background:
                                "linear-gradient(110deg, #0879ed 0%, #1760df 100%)",
                            border:
                                "1px solid rgba(100, 195, 255, 0.7)",
                            boxShadow:
                                "0 0 12px rgba(0, 125, 255, 0.25)",

                            "&:hover": {
                                background:
                                    "linear-gradient(110deg, #1697ff 0%, #176eea 100%)",
                                boxShadow:
                                    "0 0 16px rgba(0, 145, 255, 0.4)",
                            },
                        }}
                    >
                        {saving
                            ? "Saving..."
                            : selectedWorkType
                                ? "Update"
                                : "Create"}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
