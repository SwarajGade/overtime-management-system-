import { useState } from "react";

import {
    Alert,
    Button,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    Paper,
    Stack,
    Switch,
    TextField,
} from "@mui/material";

import AddOutlinedIcon from
    "@mui/icons-material/AddOutlined";

import EditOutlinedIcon from
    "@mui/icons-material/EditOutlined";

import {
    DataGrid,
    type GridColDef,
} from "@mui/x-data-grid";

import PageHeader from
    "../../../components/common/PageHeader";

import {
    getErrorMessage,
} from "../../../utils/errorUtils";

import {
    useProductivityWorkTypes,
    useCreateProductivityWorkType,
    useUpdateProductivityWorkType,
} from "../hooks/useProductivityWorkTypes";

import type {
    ProductivityWorkType,
    CreateProductivityWorkTypeRequest,
} from "../types/productivityWorkType.types";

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

export default function WorkTypeManagementPage() {

    const workTypesQuery =
        useProductivityWorkTypes();

    const createMutation =
        useCreateProductivityWorkType();

    const updateMutation =
        useUpdateProductivityWorkType();

    const [selectedWorkType, setSelectedWorkType] =
        useState<ProductivityWorkType | null>(null);

    const [dialogOpen, setDialogOpen] =
        useState(false);

    const [form, setForm] =
        useState<WorkTypeForm>(EMPTY_FORM);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");

    const saving =
        createMutation.isPending ||
        updateMutation.isPending;

    // Open Create Dialog
    const handleCreate = () => {
        setSelectedWorkType(null);
        setForm({ ...EMPTY_FORM });
        setError("");
        setSuccess("");
        setDialogOpen(true);
    };

    // Open Edit Dialog
    const handleEdit = (
        workType: ProductivityWorkType,
    ) => {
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

    // Close Dialog
    const handleClose = () => {
        if (saving) {
            return;
        }

        setDialogOpen(false);
        setError("");
    };

    // Create or Update Work Type
    const handleSave = async () => {
        if (saving) {
            return;
        }

        setError("");

        const name = form.name.trim();
        const targetText = form.target.trim();

        if (!name) {
            setError("Work name is required");
            return;
        }

        if (name.length > 100) {
            setError(
                "Work name cannot exceed 100 characters",
            );
            return;
        }

        if (
            !/^\d{1,9}(\.\d{1,3})?$/.test(targetText)
        ) {
            setError(
                "Enter a valid target with up to 3 decimal places",
            );
            return;
        }

        const target = Number(targetText);

        if (
            !Number.isFinite(target) ||
            target <= 0
        ) {
            setError(
                "Target must be greater than zero",
            );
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

                setSuccess(
                    "Work type updated successfully",
                );
            } else {
                await createMutation.mutateAsync(
                    request,
                );

                setSuccess(
                    "Work type created successfully",
                );
            }

            setDialogOpen(false);

        } catch (exception) {
            setError(
                getErrorMessage(exception),
            );
        }
    };

    const columns: GridColDef<ProductivityWorkType>[] = [
        {
            field: "name",
            headerName: "Work Name",
            minWidth: 220,
            flex: 1,
        },
        {
            field: "target",
            headerName: "Target",
            type: "number",
            minWidth: 160,
            flex: 1,
        },
        {
            field: "active",
            headerName: "Active",
            width: 140,
            renderCell: ({ row }) => (
                <Chip
                    label={
                        row.active
                            ? "Active"
                            : "Inactive"
                    }
                    color={
                        row.active
                            ? "success"
                            : "default"
                    }
                    size="small"
                    variant="outlined"
                />
            ),
        },
        {
            field: "actions",
            headerName: "Actions",
            width: 120,
            sortable: false,
            filterable: false,
            renderCell: ({ row }) => (
                <Button
                    size="small"
                    startIcon={<EditOutlinedIcon />}
                    onClick={() => handleEdit(row)}
                >
                    Edit
                </Button>
            ),
        },
    ];

    return (
        <Stack spacing={3}>

            {/* Page Header */}
            <Stack
                direction={{
                    xs: "column",
                    sm: "row",
                }}
                spacing={2}
                sx={{
                    justifyContent: "space-between",
                    alignItems: {
                        sm: "center",
                    },
                }}
            >
                <PageHeader
                    title="Work Type Configuration"
                />

                <Button
                    variant="contained"
                    startIcon={<AddOutlinedIcon />}
                    onClick={handleCreate}
                >
                    Add Work Type
                </Button>
            </Stack>

            {/* Success Message */}
            {success && (
                <Alert
                    severity="success"
                    onClose={() => setSuccess("")}
                >
                    {success}
                </Alert>
            )}

            {/* Query Error */}
            {workTypesQuery.isError && (
                <Alert
                    severity="error"
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            onClick={() =>
                                void workTypesQuery.refetch()
                            }
                        >
                            Retry
                        </Button>
                    }
                >
                    {getErrorMessage(
                        workTypesQuery.error,
                    )}
                </Alert>
            )}

            {/* Work Types Table */}
            <Paper
                variant="outlined"
                sx={{
                    borderRadius: 2,
                    overflow: "hidden",
                }}
            >
                <DataGrid
                    rows={workTypesQuery.data ?? []}
                    columns={columns}
                    loading={workTypesQuery.isPending}
                    disableRowSelectionOnClick
                    autoHeight
                    rowHeight={48}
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
                        noRowsLabel:
                            "No work types configured",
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
            </Paper>

            {/* Create / Edit Dialog */}
            <Dialog
                open={dialogOpen}
                onClose={handleClose}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>
                    {selectedWorkType
                        ? "Edit Work Type"
                        : "Add Work Type"}
                </DialogTitle>

                <DialogContent>
                    <Stack
                        spacing={2.5}
                        sx={{ pt: 1 }}
                    >
                        {error && (
                            <Alert severity="error">
                                {error}
                            </Alert>
                        )}

                        {/* Work Name */}
                        <TextField
                            label="Work Name"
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
                        />

                        {/* Target */}
                        <TextField
                            label="Target"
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
                        />

                        {/* Active */}
                        <FormControlLabel
                            label="Active"
                            control={
                                <Switch
                                    checked={form.active}
                                    disabled={saving}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            active:
                                                event.target.checked,
                                        }))
                                    }
                                />
                            }
                        />
                    </Stack>
                </DialogContent>

                <DialogActions>
                    <Button
                        disabled={saving}
                        onClick={handleClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        disabled={saving}
                        onClick={() => void handleSave()}
                    >
                        {saving ? "Saving..." : "Save"}
                    </Button>
                </DialogActions>
            </Dialog>
        </Stack>
    );
}