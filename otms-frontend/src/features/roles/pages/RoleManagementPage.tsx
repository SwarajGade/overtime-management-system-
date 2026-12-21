import {
    useCallback,
    useMemo,
    useState,
} from "react";

import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Snackbar,
    Stack,
    Typography,
} from "@mui/material";

import AddOutlinedIcon from "@mui/icons-material/AddOutlined";

import PageHeader from "../../../components/common/PageHeader";
import { getErrorMessage } from "../../../utils/errorUtils";
import { SUPER_ADMIN_ROLE } from "../../../config/constants";

import RoleSummaryCards from "../components/RoleSummaryCard";
import RoleFilters from "../components/RoleFilters";
import RoleTable from "../components/RoleTable";
import RolePermissionsDialog from "../components/RolePermissionsDialog";

import RoleFormDialog, {
    type RoleFormSubmission,
} from "../components/RoleFormDialog";

import { useRoles } from "../hooks/useRoles";
import { useAccess } from "../../auth/hooks/useAccess";

import type {
    Role,
    RoleFilter,
} from "../types/role.types";

const DEFAULT_FILTER: RoleFilter = {
    search: "",
    status: "ALL",
};

type RoleDialogState =
    | { mode: "create" }
    | { mode: "edit"; role: Role }
    | null;

function isSuperAdminRole(role: Role): boolean {
    return role.code === SUPER_ADMIN_ROLE;
}

function isProtectedRole(role: Role): boolean {
    return role.systemRole || isSuperAdminRole(role);
}

export default function RoleManagementPage() {
    const access = useAccess();
    const rights = access.data?.permissions ?? [];
    const canCreate = rights.includes("ROLE_CREATE");
    const canUpdate = rights.includes("ROLE_UPDATE");
    const canUpdateStatus = rights.includes("ROLE_STATUS_UPDATE");
    const canAssignPermissions = access.data?.roles.includes(SUPER_ADMIN_ROLE) ?? false;

    // API queries and mutations

    const {
        roles,
        rolesQuery,
        createMutation,
        updateMutation,
        statusMutation,
    } = useRoles();

    // Component state

    const [filter, setFilter] =
        useState<RoleFilter>(DEFAULT_FILTER);

    const [roleDialog, setRoleDialog] =
        useState<RoleDialogState>(null);

    const [statusTarget, setStatusTarget] =
        useState<Role | null>(null);
    const [permissionsTarget, setPermissionsTarget] = useState<Role | null>(null);

    const [successMessage, setSuccessMessage] =
        useState("");

    const [formError, setFormError] =
        useState("");

    const [statusError, setStatusError] =
        useState("");

    // Derived state

    const submitting =
        createMutation.isPending ||
        updateMutation.isPending;

    const statusUpdating =
        statusMutation.isPending;

    const selectedRole =
        roleDialog?.mode === "edit"
            ? roleDialog.role
            : null;

    const statusAction =
        statusTarget?.active
            ? "Deactivate"
            : "Activate";

    // Role filtering

    const filteredRoles = useMemo(() => {

        const search =
            filter.search.trim().toLowerCase();

        return roles.filter((role) => {

            const matchesSearch =
                role.name.toLowerCase().includes(search) ||
                role.code.toLowerCase().includes(search);

            const matchesStatus =
                filter.status === "ALL" ||
                role.active === (filter.status === "ACTIVE");

            return matchesSearch && matchesStatus;
        });

    }, [roles, filter]);

    // Create role

    const handleCreate = () => {

        if (submitting) {
            return;
        }

        setFormError("");
        setRoleDialog({ mode: "create" });
    };

    // Edit role

    const handleEdit = useCallback((role: Role) => {

        if (isProtectedRole(role) || !canUpdate) {
            return;
        }

        setFormError("");

        setRoleDialog({
            mode: "edit",
            role,
        });

    }, [canUpdate]);

    // Close create/edit dialog

    const handleCloseRoleDialog = () => {

        if (submitting) {
            return;
        }

        setRoleDialog(null);
        setFormError("");
    };

    // Create or update role

    const handleSubmit = async (
        submission: RoleFormSubmission
    ) => {

        if (submitting || !roleDialog) {
            return;
        }

        setFormError("");

        try {

            if (submission.mode === "edit") {

                if (
                    roleDialog.mode !== "edit" ||
                    roleDialog.role.id !== submission.id ||
                    isSuperAdminRole(roleDialog.role)
                ) {
                    setFormError(
                        "This role cannot be modified."
                    );
                    return;
                }

                await updateMutation.mutateAsync({
                    id: submission.id,
                    request: submission.request,
                });

                setSuccessMessage(
                    "Role updated successfully."
                );

            } else {

                if (roleDialog.mode !== "create") {
                    return;
                }

                await createMutation.mutateAsync(
                    submission.request
                );

                setSuccessMessage(
                    "Role created successfully."
                );
            }

            setRoleDialog(null);

        } catch (error) {

            setFormError(
                getErrorMessage(error)
            );
        }
    };

    // Open status confirmation dialog

    const handleStatusChange = useCallback(
        (role: Role) => {

            if (isProtectedRole(role)) {
                return;
            }

            setStatusError("");
            setStatusTarget(role);

        },
        []
    );

    // Close status confirmation dialog

    const handleCloseStatusDialog = () => {

        if (statusUpdating) {
            return;
        }

        setStatusTarget(null);
        setStatusError("");
    };

    // Activate or deactivate role

    const confirmStatusChange = async () => {

        if (
            !statusTarget ||
            statusUpdating ||
            isProtectedRole(statusTarget)
        ) {
            return;
        }

        setStatusError("");

        const nextStatus = !statusTarget.active;

        try {

            await statusMutation.mutateAsync({
                id: statusTarget.id,
                request: {
                    active: nextStatus,
                    version: statusTarget.version,
                },
            });

            setSuccessMessage(
                nextStatus
                    ? "Role activated successfully."
                    : "Role deactivated successfully."
            );

            setStatusTarget(null);

        } catch (error) {

            setStatusError(
                getErrorMessage(error)
            );
        }
    };

    // Close success notification

    const handleCloseSnackbar = () => {
        setSuccessMessage("");
    };

    return (
        <Stack spacing={3}>

            {/* Page header */}

            <Stack
                direction={{
                    xs: "column",
                    sm: "row",
                }}
                spacing={2}
                sx={{
                    justifyContent: "space-between",
                    alignItems: {
                        xs: "stretch",
                        sm: "center",
                    },
                }}
            >
                <Box sx={{ minWidth: 0 }}>

                    <PageHeader
                        title="Role Management"
                    />

                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        Create and manage organizational roles.
                    </Typography>

                </Box>

                {canCreate && <Button
                    variant="contained"
                    startIcon={<AddOutlinedIcon />}
                    onClick={handleCreate}
                    disabled={submitting}
                    sx={{
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                    }}
                >
                    Add Role
                </Button>}

            </Stack>

            {/* API error */}

            {rolesQuery.isError && (
                <Alert
                    severity="error"
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            disabled={rolesQuery.isFetching}
                            onClick={() => {
                                void rolesQuery.refetch();
                            }}
                        >
                            Retry
                        </Button>
                    }
                >
                    {getErrorMessage(rolesQuery.error)}
                </Alert>
            )}

            {/* Role statistics */}

            <RoleSummaryCards roles={roles} />

            {/* Search and status filters */}

            <RoleFilters
                filter={filter}
                onChange={setFilter}
            />

            {/* Role data table */}

            <RoleTable
                roles={filteredRoles}
                loading={rolesQuery.isPending}
                statusUpdating={statusUpdating}
                onEdit={handleEdit}
                onStatusChange={handleStatusChange}
                onPermissions={setPermissionsTarget}
                canUpdate={canUpdate}
                canUpdateStatus={canUpdateStatus}
                canAssignPermissions={canAssignPermissions}
            />
            {permissionsTarget && canAssignPermissions && <RolePermissionsDialog role={permissionsTarget} onClose={() => setPermissionsTarget(null)} onSaved={() => { setPermissionsTarget(null); setSuccessMessage("Role permissions updated successfully."); }} />}

            {/* Create/Edit role dialog */}

            {roleDialog && (
                <RoleFormDialog
                    key={selectedRole?.id ?? "create"}
                    open
                    role={selectedRole}
                    submitting={submitting}
                    error={formError}
                    onClose={handleCloseRoleDialog}
                    onSubmit={handleSubmit}
                />
            )}

            {/* Activate/Deactivate confirmation dialog */}

            <Dialog
                open={statusTarget !== null}
                onClose={handleCloseStatusDialog}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>
                    {statusAction} Role
                </DialogTitle>

                <DialogContent>

                    <Stack spacing={2}>

                        {statusError && (
                            <Alert severity="error">
                                {statusError}
                            </Alert>
                        )}

                        <DialogContentText>
                            Are you sure you want to{" "}
                            {statusAction.toLowerCase()}{" "}
                            <strong>
                                {statusTarget?.name}
                            </strong>
                            ?
                        </DialogContentText>

                    </Stack>

                </DialogContent>

                <DialogActions sx={{ p: 2 }}>

                    <Button
                        onClick={handleCloseStatusDialog}
                        disabled={statusUpdating}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        color={
                            statusTarget?.active
                                ? "error"
                                : "success"
                        }
                        disabled={
                            !statusTarget ||
                            statusUpdating
                        }
                        onClick={confirmStatusChange}
                        startIcon={
                            statusUpdating
                                ? (
                                    <CircularProgress
                                        size={16}
                                        color="inherit"
                                    />
                                )
                                : undefined
                        }
                    >
                        {statusUpdating
                            ? "Updating..."
                            : statusAction}
                    </Button>

                </DialogActions>

            </Dialog>

            {/* Success notification */}

            <Snackbar
                open={Boolean(successMessage)}
                autoHideDuration={4000}
                anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "right",
                }}
                onClose={handleCloseSnackbar}
            >
                <Alert
                    severity="success"
                    variant="filled"
                    onClose={handleCloseSnackbar}
                    sx={{ width: "100%" }}
                >
                    {successMessage}
                </Alert>
            </Snackbar>

        </Stack>
    );
}
