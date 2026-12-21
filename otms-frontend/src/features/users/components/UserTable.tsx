import { useMemo } from "react";

import {
  Box,
  Chip,
  IconButton,
  Stack,
  Tooltip,
} from "@mui/material";

import EditIcon from "@mui/icons-material/Edit";
import LockIcon from "@mui/icons-material/Lock";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";

import {
  DataGrid,
  type GridColDef,
  type GridPaginationModel,
} from "@mui/x-data-grid";

import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";

import type { User } from "../types/user.types";
import { SUPER_ADMIN_ROLE } from "../../../config/constants";

interface UserTableProps {
  users: User[];
  totalUsers: number;
  loading: boolean;
  currentUserId?: number;
  paginationModel: GridPaginationModel;
  onPaginationChange: (
    model: GridPaginationModel
  ) => void;
  onEdit: (user: User) => void;
  onResetPassword: (user: User) => void;
  onStatusChange: (user: User) => void;
  onRoles: (user: User) => void;
  onRights: (user: User) => void;
  canAssignRoles: boolean;
  canUpdate: boolean;
  canUpdateStatus: boolean;
  canResetPassword: boolean;
}

export default function UserTable({
  users,
  totalUsers,
  loading,
  currentUserId,
  paginationModel,
  onPaginationChange,
  onEdit,
  onResetPassword,
  onStatusChange,
  onRights,
  onRoles,
  canAssignRoles,
  canUpdate,
  canUpdateStatus,
  canResetPassword,
}: UserTableProps) {
  const columns = useMemo<GridColDef<User>[]>(
    () => [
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
        renderCell: ({ row }) => row.email || "—",
      },
      {
        field: "assignedRoles",
        headerName: "Role",
        width: 200,
        sortable: false,

        renderCell: ({ row }) => {

          const roles = row.assignedRoles;

          if (!roles) {
            return "Unavailable";
          }

          const label = roles
            .map((role) =>
              role.active
                ? role.name
                : `${role.name} (inactive)`
            )
            .join(", ") || "Not assigned";

          return (
            <Tooltip title={label}>

              <Chip
                label={label}
                size="small"
                variant="outlined"
                color={
                  roles.some((role) => role.active)
                    ? "info"
                    : "default"
                }
                sx={{ maxWidth: "100%" }}
              />

            </Tooltip>
          );
        },
      },
      {
        field: "active",
        headerName: "Status",
        width: 115,
        sortable: false,
        renderCell: ({ row }) => (
          <Chip
            label={row.active ? "Active" : "Inactive"}
            color={row.active ? "success" : "default"}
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
        renderCell: ({ row }) =>
          row.createdAt
            ? new Date(row.createdAt).toLocaleDateString(
              "en-IN",
              {
                timeZone: "Asia/Kolkata",
                day: "2-digit",
                month: "short",
                year: "numeric",
              }
            )
            : "—",
      },
      {
        field: "actions",
        headerName: "Actions",
        width: 190,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,

        renderCell: ({ row: user }) => {
          const isCurrentUser =
            user.id === currentUserId;

          const isSuperAdmin =
            !!user.assignedRoles?.some(
              (role) => role.code === SUPER_ADMIN_ROLE
            );

          const isProtected =
            isCurrentUser || isSuperAdmin;

          return (
            <Stack
              direction="row"
              spacing={0.5}
              sx={{
                alignItems: "center",
                height: "100%",
              }}
            >
              {/* Edit User */}

              {canAssignRoles && (
                <>

                  {/* Assign Role */}
                  <Tooltip title="Assign Role">

                    <span>

                      <IconButton
                        size="small"
                        disabled={isProtected}
                        aria-label={`Assign role to ${user.username}`}
                        onClick={() => onRoles(user)}
                      >
                        <GroupOutlinedIcon fontSize="small" />
                      </IconButton>

                    </span>

                  </Tooltip>

                  {/* Manage Individual Rights */}
                  <Tooltip title="Manage Rights">

                    <span>

                      <IconButton
                        size="small"
                        disabled={isProtected}
                        aria-label={`Manage rights for ${user.username}`}
                        onClick={() => onRights(user)}
                      >
                        <AdminPanelSettingsOutlinedIcon
                          fontSize="small"
                        />
                      </IconButton>

                    </span>

                  </Tooltip>

                </>
              )}
              {canUpdate && <Tooltip
                title={
                  isProtected
                    ? "Protected user account"
                    : "Edit user"
                }
              >
                <span>
                  <IconButton
                    size="small"
                    color="primary"
                    disabled={isProtected}
                    aria-label={`Edit ${user.username}`}
                    onClick={() => onEdit(user)}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>}

              {/* Reset Password */}
              {canResetPassword && <Tooltip
                title={
                  isProtected
                    ? "Use profile to change your own password"
                    : "Reset password"
                }
              >
                <span>
                  <IconButton
                    size="small"
                    color="warning"
                    disabled={isProtected}
                    aria-label={`Reset password for ${user.username}`}
                    onClick={() => onResetPassword(user)}
                  >
                    <LockIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>}

              {/* Activate / Deactivate */}
              {canUpdateStatus && <Tooltip
                title={
                  isProtected
                    ? "Protected user account"
                    : user.active
                      ? "Deactivate user"
                      : "Activate user"
                }
              >
                <span>
                  <IconButton
                    size="small"
                    color={user.active ? "error" : "success"}
                    disabled={isProtected}
                    aria-label={
                      user.active
                        ? `Deactivate ${user.username}`
                        : `Activate ${user.username}`
                    }
                    onClick={() => onStatusChange(user)}
                  >
                    {user.active ? (
                      <BlockIcon fontSize="small" />
                    ) : (
                      <CheckCircleIcon fontSize="small" />
                    )}
                  </IconButton>
                </span>
              </Tooltip>}
            </Stack>
          );
        },
      },
    ],
    [
      currentUserId,
      onEdit,
      onResetPassword,
      onStatusChange,
      onRoles,
      onRights,
      canAssignRoles,
      canUpdate,
      canUpdateStatus,
      canResetPassword,
    ]
  );

  return (
    <Box
      sx={{
        height: 620,
        width: "100%",
        minWidth: 0,
      }}
    >
      <DataGrid<User>
        rows={users}
        columns={columns}
        loading={loading}
        rowCount={totalUsers}
        paginationMode="server"
        paginationModel={paginationModel}
        onPaginationModelChange={onPaginationChange}
        pageSizeOptions={[10, 20, 50, 100]}
        disableRowSelectionOnClick
        disableColumnFilter
        disableColumnMenu
        disableColumnSelector
        rowHeight={60}
        localeText={{
          noRowsLabel: "No users found",
        }}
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
  );
}
