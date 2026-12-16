import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  TextField,
  MenuItem,
  Tooltip,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import LockIcon from "@mui/icons-material/Lock";
import RefreshIcon from "@mui/icons-material/Refresh";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

import { DataGrid } from "@mui/x-data-grid";

import type {
  GridColDef,
  GridPaginationModel,
} from "@mui/x-data-grid";

import PageHeader from "../../../components/common/PageHeader";
import ConfirmDialog from "../../../components/common/ConfirmDialog";

import CreateUserDialog from "../components/CreateUserDialog";
import EditUserDialog from "../components/EditUserDialog";
import ResetPasswordDialog from "../components/ResetPasswordDialog";
import UserRoleChip from "../components/UserRoleChip";

import {
  useUsers,
  useUpdateUserStatus,
} from "../hooks/useUsers";

import { useAuth } from "../../auth/hooks/useAuth";
import { getErrorMessage } from "../../../utils/errorUtils";

import type { User } from "../types/user.types";
import type { RoleType } from "../../../types/common.types";
import { ROLE_LABELS } from "../../../config/constants";

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const canManage = currentUser?.fullAccess === true;
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<RoleType | "">("");
  const [status, setStatus] = useState("");

  const [paginationModel, setPaginationModel] =
    useState<GridPaginationModel>({
      page: 0,
      pageSize: 20,
    });

  const [createOpen, setCreateOpen] =
    useState(false);

  const [editUser, setEditUser] =
    useState<User | null>(null);

  const [passwordUser, setPasswordUser] =
    useState<User | null>(null);

  const [statusUser, setStatusUser] =
    useState<User | null>(null);

  const [notification, setNotification] =
    useState<{
      message: string;
      severity: "success" | "error";
    } | null>(null);

  const usersQuery = useUsers({
    page: paginationModel.page,
    size: paginationModel.pageSize,
    sort: "id,desc",
    search: search.trim() || undefined,
    role: role || undefined,
    active: status ? status === "active" : undefined,
  });

  const updateStatus = useUpdateUserStatus();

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

  const handleStatusChange = async () => {
    if (!statusUser) return;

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

  const columns: GridColDef<User>[] = [
    {
      field: "id",
      headerName: "ID",
      width: 75,
      sortable: false,
    },
    {
      field: "fullName",
      headerName: "Full Name",
      flex: 1,
      minWidth: 180,
      sortable: false,
    },
    {
      field: "username",
      headerName: "Username",
      flex: 1,
      minWidth: 140,
      sortable: false,
    },
    {
      field: "email",
      headerName: "Email",
      flex: 1,
      minWidth: 200,
      sortable: false,
      renderCell: (params) =>
        params.row.email || "—",
    },
    {
      field: "role",
      headerName: "Role",
      minWidth: 185,
      sortable: false,
      renderCell: (params) => (
        <UserRoleChip role={params.row.role} />
      ),
    },
    {
      field: "active",
      headerName: "Status",
      width: 115,
      sortable: false,
      renderCell: (params) => (
        <Chip
          label={
            params.row.active
              ? "Active"
              : "Inactive"
          }
          color={
            params.row.active
              ? "success"
              : "default"
          }
          size="small"
          variant="outlined"
        />
      ),
    },
    {
      field: "createdAt",
      headerName: "Created On",
      width: 135,
      sortable: false,
      renderCell: (params) =>
        new Date(
          params.row.createdAt
        ).toLocaleDateString("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 150,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,

      renderCell: (params) => {
        const user = params.row;

        const isCurrentUser =
          user.id === currentUser?.id;

        if (!canManage) return null;
        return (
          <Stack
            direction="row"
            spacing={0.5}
            sx={{
              alignItems: "center",
              height: "100%",
            }}
          >
            <Tooltip
              title={
                isCurrentUser
                  ? "Self-editing is restricted"
                  : "Edit user"
              }
            >
              <span>
                <IconButton
                  size="small"
                  color="primary"
                  aria-label={`Edit ${user.username}`}
                  disabled={isCurrentUser}
                  onClick={() => setEditUser(user)}
                >
                  <EditIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title="Reset password">
              <IconButton
                size="small"
                color="warning"
                aria-label={
                  `Reset password for ${user.username}`
                }
                onClick={() => setPasswordUser(user)}
              >
                <LockIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip
              title={
                isCurrentUser
                  ? "Cannot deactivate your own account here"
                  : user.active
                    ? "Deactivate user"
                    : "Activate user"
              }
            >
              <span>
                <IconButton
                  size="small"
                  color={
                    user.active
                      ? "error"
                      : "success"
                  }
                  disabled={isCurrentUser}
                  aria-label={
                    user.active
                      ? `Deactivate ${user.username}`
                      : `Activate ${user.username}`
                  }
                  onClick={() => setStatusUser(user)}
                >
                  {user.active ? (
                    <BlockIcon fontSize="small" />
                  ) : (
                    <CheckCircleIcon fontSize="small" />
                  )}
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        );
      },
    },
  ];

  return (
    <Box>
      <PageHeader
        title="User Management"
        description="Manage application users and access permissions."
        actions={canManage ?
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateOpen(true)}
          >
            Add User
          </Button>
        : undefined}
      />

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
          {search.trim() || role || status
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

      {usersQuery.isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button
              color="inherit"
              onClick={() => usersQuery.refetch()}
            >
              Retry
            </Button>
          }
        >
          {getErrorMessage(usersQuery.error)}
        </Alert>
      )}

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
            <IconButton
              aria-label="Refresh users"
              disabled={usersQuery.isFetching}
              onClick={() => usersQuery.refetch()}
            >
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Stack>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
          <TextField
            label="Search name, username or email"
            size="small"
            value={search}
            sx={{ flex: 1 }}
            onChange={(event) => {
              setSearch(event.target.value);
              setPaginationModel((model) => ({ ...model, page: 0 }));
            }}
          />
          <TextField
            select
            label="Role"
            size="small"
            value={role}
            sx={{ minWidth: 180 }}
            onChange={(event) => {
              setRole(event.target.value as RoleType | "");
              setPaginationModel((model) => ({ ...model, page: 0 }));
            }}
          >
            <MenuItem value="">All roles</MenuItem>
            {Object.entries(ROLE_LABELS).map(([value, label]) => (
              <MenuItem key={value} value={value}>{label}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Status"
            size="small"
            value={status}
            sx={{ minWidth: 140 }}
            onChange={(event) => {
              setStatus(event.target.value);
              setPaginationModel((model) => ({ ...model, page: 0 }));
            }}
          >
            <MenuItem value="">All statuses</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </TextField>
        </Stack>
        <Box sx={{ height: 620, width: "100%" }}>
          <DataGrid<User>
            rows={usersQuery.data?.content ?? []}
            columns={columns}
            loading={usersQuery.isFetching}
            rowCount={
              usersQuery.data?.totalElements ?? 0
            }
            paginationMode="server"
            paginationModel={paginationModel}
            onPaginationModelChange={
              setPaginationModel
            }
            pageSizeOptions={[10, 20, 50, 100]}
            disableRowSelectionOnClick
            disableColumnFilter
            disableColumnMenu
            disableColumnSelector
            rowHeight={60}
            sx={{
              border: 0,
              "& .MuiDataGrid-columnHeaders": {
                backgroundColor: "#F8FAFC",
              },
              "& .MuiDataGrid-columnHeaderTitle": {
                fontWeight: 600,
              },
            }}
          />
        </Box>
      </Paper>

      {canManage && <CreateUserDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() =>
          showSuccess("User created successfully")
        }
      />}

      {editUser && (
        <EditUserDialog
          key={editUser.id}
          user={editUser}
          onClose={() => setEditUser(null)}
          onSuccess={() =>
            showSuccess("User updated successfully")
          }
        />
      )}

      {passwordUser && (
        <ResetPasswordDialog
          key={passwordUser.id}
          user={passwordUser}
          onClose={() => setPasswordUser(null)}
          onSuccess={() =>
            showSuccess("Password reset successfully")
          }
        />
      )}

      <ConfirmDialog
        open={!!statusUser}
        title={
          statusUser?.active
            ? "Deactivate User"
            : "Activate User"
        }
        message={
          statusUser?.active
            ? `Deactivate ${statusUser.fullName}? This user will no longer be able to access the application.`
            : `Activate ${statusUser?.fullName ?? ""}? This user will regain application access.`
        }
        confirmLabel={
          statusUser?.active
            ? "Deactivate"
            : "Activate"
        }
        loading={updateStatus.isPending}
        onConfirm={handleStatusChange}
        onCancel={() => setStatusUser(null)}
      />

      <Snackbar
        open={!!notification}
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
