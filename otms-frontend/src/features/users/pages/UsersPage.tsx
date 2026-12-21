import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";

import type { GridPaginationModel } from "@mui/x-data-grid";

import PageHeader from "../../../components/common/PageHeader";
import ConfirmDialog from "../../../components/common/ConfirmDialog";

import CreateUserDialog from "../components/CreateUserDialog";
import EditUserDialog from "../components/EditUserDialog";
import ResetPasswordDialog from "../components/ResetPasswordDialog";
import UserFilters from "../components/UserFilters";
import UserTable from "../components/UserTable";
import UserPermissionsDialog from "../components/UserPermissionsDialog";
import UserRolesDialog from "../components/UserRolesDialog";

import {
  useUsers,
  useUpdateUserStatus,
} from "../hooks/useUsers";

import { useAuth } from "../../auth/hooks/useAuth";
import { useAccess } from "../../auth/hooks/useAccess";
import { getErrorMessage } from "../../../utils/errorUtils";
import { SUPER_ADMIN_ROLE } from "../../../config/constants";

import type { User } from "../types/user.types";
import { useQuery } from "@tanstack/react-query";
import { userApi } from "../api/userApi";

type Notification = {
  message: string;
  severity: "success" | "error";
};

export default function UsersPage() {

  const { user: currentUser } = useAuth();
  const access = useAccess();
  const permissions = access.data?.permissions ?? [];
  const canView = permissions.includes("USER_VIEW");
  const canCreate = permissions.includes("USER_CREATE");
  const canUpdate = permissions.includes("USER_UPDATE");
  const canUpdateStatus = permissions.includes("USER_STATUS_UPDATE");
  const canResetPassword = permissions.includes("USER_PASSWORD_RESET");

  const canAssignRoles =
    access.data?.roles.includes(SUPER_ADMIN_ROLE) ?? false;

  const rolesQuery = useQuery({
    queryKey: ["users", "role-filter-options"],
    queryFn: userApi.getRoleFilterOptions,
    enabled: canView,
  });
  const filterRoles = rolesQuery.data ?? [];

  // Filters
  const [search, setSearch] = useState("");

  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  // Pagination
  const [paginationModel, setPaginationModel] =
    useState<GridPaginationModel>({
      page: 0,
      pageSize: 20,
    });

  // Dialogs
  const [createOpen, setCreateOpen] =
    useState(false);

  const [editUser, setEditUser] =
    useState<User | null>(null);

  const [passwordUser, setPasswordUser] =
    useState<User | null>(null);

  const [statusUser, setStatusUser] =
    useState<User | null>(null);

  const [rolesUser, setRolesUser] =
    useState<User | null>(null);

  const [rightsUser, setRightsUser] =
    useState<User | null>(null);

  // Notifications
  const [notification, setNotification] =
    useState<Notification | null>(null);

  // API
  const usersQuery = useUsers({
    page: paginationModel.page,
    size: paginationModel.pageSize,
    sort: "id,desc",
    search: search.trim() || undefined,
    roleId:
      role && role !== "UNASSIGNED"
        ? Number(role)
        : undefined,
    unassigned:
      role === "UNASSIGNED"
        ? true
        : undefined,
    active:
      status
        ? status === "active"
        : undefined,
  }, canView);

  const updateStatus = useUpdateUserStatus();

  const hasFilters = Boolean(
    search.trim() || role || status
  );

  // Pagination handlers
  const resetPagination = () => {
    setPaginationModel((previous) => ({
      ...previous,
      page: 0,
    }));
  };

  // Filter handlers
  const handleSearchChange = (value: string) => {
    setSearch(value);
    resetPagination();
  };

  const handleRoleChange = (value: string) => {
    setRole(value);
    resetPagination();
  };

  const handleStatusFilterChange = (
    value: string
  ) => {
    setStatus(value);
    resetPagination();
  };

  const handleResetFilters = () => {
    setSearch("");
    setRole("");
    setStatus("");
    resetPagination();
  };

  // Notification handlers
  const showSuccess = (message: string) => {
    setNotification({
      message,
      severity: "success",
    });
  };

  const showError = (message: string) => {
    setNotification({
      message,
      severity: "error",
    });
  };

  // User activation/deactivation
  const handleStatusChange = async () => {

    if (!statusUser || updateStatus.isPending) {
      return;
    }

    try {

      await updateStatus.mutateAsync({
        id: statusUser.id,
        request: {
          active: !statusUser.active,
        },
      });

      showSuccess(
        statusUser.active
          ? "User deactivated successfully"
          : "User activated successfully"
      );

      setStatusUser(null);

    } catch (error) {
      showError(getErrorMessage(error));
    }
  };

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>

      {/* Page Header */}
      <PageHeader
        title="User Management"
        description="Manage application users and access permissions."
        actions={canCreate ?
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateOpen(true)}
          >
            Add User
          </Button> : undefined
        }
      />

      {!canView && (
        <Alert severity="info" sx={{ mb: 2 }}>
          User creation is available. Viewing the user directory requires USER_VIEW.
        </Alert>
      )}

      {/* User Summary */}
      <Paper
        variant="outlined"
        sx={{
          p: 3,
          mb: 3,
        }}
      >
        <Typography
          variant="body2"
          color="text.secondary"
        >
          {hasFilters
            ? "Matching Users"
            : "Total Registered Users"}
        </Typography>

        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            mt: 1,
          }}
        >
          {usersQuery.data?.totalElements ?? "—"}
        </Typography>
      </Paper>

      {/* API Error */}
      {usersQuery.isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => usersQuery.refetch()}
            >
              Retry
            </Button>
          }
        >
          {getErrorMessage(usersQuery.error)}
        </Alert>
      )}

      {/* Registered Users */}
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          width: "100%",
          minWidth: 0,
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            mb: 2,
          }}
        >
          <Typography
            variant="h6"
            sx={{ fontWeight: 600 }}
          >
            Registered Users
          </Typography>

          <Tooltip title="Refresh users">
            <span>
              <IconButton
                aria-label="Refresh users"
                disabled={usersQuery.isFetching}
                onClick={() => usersQuery.refetch()}
              >
                <RefreshIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>

        {/* Filters */}
        <UserFilters
          search={search}
          role={role}
          roles={filterRoles}
          rolesLoading={canView && rolesQuery.isPending}
          rolesError={
            canView && rolesQuery.isError
              ? getErrorMessage(rolesQuery.error)
              : undefined
          }
          status={status}
          onSearchChange={handleSearchChange}
          onRoleChange={handleRoleChange}
          onStatusChange={handleStatusFilterChange}
          onReset={handleResetFilters}
        />
        {/* User Table */}
        <UserTable
          users={usersQuery.data?.content ?? []}
          totalUsers={
            usersQuery.data?.totalElements ?? 0
          }
          loading={usersQuery.isFetching}
          currentUserId={currentUser?.id}
          paginationModel={paginationModel}
          onPaginationChange={setPaginationModel}
          onEdit={setEditUser}
          onResetPassword={setPasswordUser}
          onStatusChange={setStatusUser}
          onRoles={setRolesUser}
          onRights={setRightsUser}
          canAssignRoles={canAssignRoles}
          canUpdate={canUpdate}
          canUpdateStatus={canUpdateStatus}
          canResetPassword={canResetPassword}
        />
      </Paper>

      {/* Create User Dialog */}
      {canCreate && <CreateUserDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() =>
          showSuccess("User created successfully")
        }
      />}

      {/* Edit User Dialog */}
      {editUser && canUpdate && (
        <EditUserDialog
          key={editUser.id}
          user={editUser}
          onClose={() => setEditUser(null)}
          onSuccess={() =>
            showSuccess("User updated successfully")
          }
        />
      )}

      {/* Assign Role Dialog */}
      {rolesUser && canAssignRoles && (
        <UserRolesDialog
          key={rolesUser.id}
          user={rolesUser}
          onClose={() => setRolesUser(null)}
          onSaved={() => {
            setRolesUser(null);

            showSuccess(
              "User role updated successfully"
            );
          }}
        />
      )}

      {/* Individual Rights Dialog */}
      {rightsUser && canAssignRoles && (
        <UserPermissionsDialog
          key={rightsUser.id}
          user={rightsUser}
          onClose={() => setRightsUser(null)}
          onSaved={() => {
            setRightsUser(null);

            showSuccess(
              "Individual rights updated successfully"
            );
          }}
        />
      )}

      {/* Reset Password Dialog */}
      {passwordUser && canResetPassword && (
        <ResetPasswordDialog
          key={passwordUser.id}
          user={passwordUser}
          onClose={() => setPasswordUser(null)}
          onSuccess={() =>
            showSuccess("Password reset successfully")
          }
        />
      )}

      {/* Status Confirmation */}
      <ConfirmDialog
        open={statusUser !== null}
        title={
          statusUser?.active
            ? "Deactivate User"
            : "Activate User"
        }
        message={
          statusUser?.active
            ? `Deactivate ${statusUser.fullName}? This user will no longer be able to access the application.`
            : `Activate ${statusUser?.fullName ?? ""}? This user will regain application access subject to assigned permissions.`
        }
        confirmLabel={
          statusUser?.active
            ? "Deactivate"
            : "Activate"
        }
        loading={updateStatus.isPending}
        onConfirm={handleStatusChange}
        onCancel={() => {
          if (!updateStatus.isPending) {
            setStatusUser(null);
          }
        }}
      />

      {/* Notifications */}
      <Snackbar
        open={notification !== null}
        autoHideDuration={5000}
        onClose={() => setNotification(null)}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert
          severity={
            notification?.severity ?? "success"
          }
          variant="filled"
          onClose={() => setNotification(null)}
        >
          {notification?.message}
        </Alert>
      </Snackbar>

    </Box>
  );
}
