import { useMemo } from "react";

import {
    Chip,
    IconButton,
    Paper,
    Stack,
    Tooltip,
} from "@mui/material";

import {
    DataGrid,
    type GridColDef,
} from "@mui/x-data-grid";

import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import VpnKeyOutlinedIcon from "@mui/icons-material/VpnKeyOutlined";

import type { Role } from "../types/role.types";
import { SUPER_ADMIN_ROLE } from "../../../config/constants";

interface Props {
    roles: Role[];
    loading: boolean;
    statusUpdating: boolean;
    onEdit: (role: Role) => void;
    onStatusChange: (role: Role) => void;
    onPermissions: (role: Role) => void;
    canUpdate: boolean;
    canUpdateStatus: boolean;
    canAssignPermissions: boolean;
}

export default function RoleTable({
    roles,
    loading,
    statusUpdating,
    onEdit,
    onStatusChange,
    onPermissions,
    canUpdate,
    canUpdateStatus,
    canAssignPermissions,
}: Props) {

    const columns = useMemo<GridColDef<Role>[]>(

        () => [
            {
                field: "code",
                headerName: "Role Code",
                minWidth: 180,
                flex: 1,
            },
            {
                field: "name",
                headerName: "Role Name",
                minWidth: 180,
                flex: 1,
            },
            {
                field: "description",
                headerName: "Description",
                minWidth: 220,
                flex: 1.5,
                renderCell: ({ row }) =>
                    row.description || "—",
            },
            {
                field: "systemRole",
                headerName: "Role Type",
                width: 140,
                renderCell: ({ row }) => (
                    <Chip
                        size="small"
                        variant="outlined"
                        label={
                            row.systemRole
                                ? "System"
                                : "Custom"
                        }
                        color={
                            row.systemRole
                                ? "primary"
                                : "default"
                        }
                    />
                ),
            },
            {
                field: "active",
                headerName: "Status",
                width: 160,
                renderCell: ({ row }) => (
                    <Chip
                        size="small"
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
                    />
                ),
            },
            {
                field: "actions",
                headerName: "Actions",
                width: 120,
                sortable: false,
                filterable: false,
                disableColumnMenu: true,

                renderCell: ({ row }) => {

                    const isSuperAdmin =
                        row.code === SUPER_ADMIN_ROLE;

                    return (
                        <Stack
                            direction="row"
                            spacing={0.5}
                            sx={{
                                alignItems: "center",
                                height: "100%",
                            }}
                        >
                            <Stack
                                direction="row"
                                spacing={0.5}
                                sx={{
                                    alignItems: "center",
                                    height: "100%",
                                }}
                            ></Stack>

                            {canAssignPermissions && <Tooltip
                                title={isSuperAdmin ? "Protected role" : "Assign permissions"}
                            >
                                <span><IconButton size="small" aria-label={`Assign permissions to ${row.name}`} disabled={isSuperAdmin} onClick={() => onPermissions(row)}><VpnKeyOutlinedIcon fontSize="small" /></IconButton></span>
                            </Tooltip>}

                            {canUpdate && <Tooltip
                                title={
                                    isSuperAdmin
                                        ? "Protected role"
                                        : "Edit role"
                                }
                            >
                                <span>
                                    <IconButton
                                        size="small"
                                        aria-label={`Edit ${row.name}`}
                                        disabled={row.systemRole}
                                        onClick={() => onEdit(row)}
                                    >
                                        <EditOutlinedIcon fontSize="small" />
                                    </IconButton>
                                </span>
                            </Tooltip>}

                            {canUpdateStatus && <Tooltip
                                title={
                                    row.systemRole
                                        ? "Protected system role"
                                        : row.active
                                            ? "Deactivate role"
                                            : "Activate role"
                                }
                            >
                                <span>
                                    <IconButton
                                        size="small"
                                        aria-label={
                                            `${row.active ? "Deactivate" : "Activate"} ${row.name}`
                                        }
                                        color={
                                            row.active
                                                ? "error"
                                                : "success"
                                        }
                                        disabled={
                                            isSuperAdmin ||
                                            row.systemRole ||
                                            statusUpdating
                                        } onClick={() =>
                                            onStatusChange(row)
                                        }
                                    >
                                        {row.active ? (
                                            <BlockOutlinedIcon fontSize="small" />
                                        ) : (
                                            <CheckCircleOutlineIcon fontSize="small" />
                                        )}
                                    </IconButton>
                                </span>
                            </Tooltip>}

                        </Stack>
                    );
                },
            },
        ],

        [onEdit, onStatusChange, onPermissions, statusUpdating, canUpdate, canUpdateStatus, canAssignPermissions]
    );

    return (
        <Paper
            variant="outlined"
            sx={{
                width: "100%",
                height: 520,
            }}
        >
            <DataGrid
                rows={roles}
                columns={columns}
                loading={loading}
                disableRowSelectionOnClick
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
                    noRowsLabel: "No roles found",
                }}
                sx={{ border: 0 }}
            />
        </Paper>
    );
}
