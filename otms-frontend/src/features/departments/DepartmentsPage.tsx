import { useState, type FormEvent } from "react";
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Paper, Stack, TextField,
} from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import PageHeader from "../../components/common/PageHeader";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { apiClient } from "../../services/apiClient";
import type { ApiResponse, PageResponse } from "../../types/api.types";
import { getErrorMessage } from "../../utils/errorUtils";
import { useAuth } from "../auth/hooks/useAuth";
import { useAccess } from "../auth/hooks/useAccess";

interface Department {
  id: number;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
}

const endpoint = "/departments";
const queryKey = ["departments"];

export default function DepartmentsPage() {
  const { user } = useAuth();
  const access = useAccess();
  const canCreate = user?.role === "ADMIN" || !!access.data?.permissions.includes("DEPARTMENT_CREATE");
  const canUpdate = user?.role === "ADMIN" || !!access.data?.permissions.includes("DEPARTMENT_UPDATE");
  const canStatus = user?.role === "ADMIN" || !!access.data?.permissions.includes("DEPARTMENT_STATUS_UPDATE");
  const queryClient = useQueryClient();
  const [pagination, setPagination] = useState({ page: 0, pageSize: 20 });
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<Department | "new" | null>(null);
  const [statusTarget, setStatusTarget] = useState<Department | null>(null);
  const [message, setMessage] = useState("");

  const departments = useQuery({
    queryKey: [...queryKey, pagination, status],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<ApiResponse<PageResponse<Department>>>(endpoint, {
        signal,
        params: {
          page: pagination.page,
          size: pagination.pageSize,
          sort: "id,desc",
          active: status ? status === "active" : undefined,
        },
      });
      return response.data.data;
    },
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const save = useMutation({
    mutationFn: async (form: { code: string; name: string; description: string }) => {
      if (editing === "new") return apiClient.post(endpoint, form);
      if (!editing) return;
      return apiClient.put(`${endpoint}/${editing.id}`, {
        name: form.name,
        description: form.description,
      });
    },
    onSuccess: async () => {
      setMessage(editing === "new" ? "Department created." : "Department updated.");
      setEditing(null);
      await refresh();
    },
  });
  const updateStatus = useMutation({
    mutationFn: (department: Department) => apiClient.patch(
      `${endpoint}/${department.id}/status`, { active: !department.active },
    ),
    onSuccess: async (_, department) => {
      setMessage(department.active ? "Department deactivated." : "Department activated.");
      setStatusTarget(null);
      setPagination((model) => ({ ...model, page: 0 }));
      await refresh();
    },
  });

  function openEditor(department: Department | "new") {
    setMessage("");
    save.reset();
    setEditing(department);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    save.mutate({
      code: String(values.get("code") ?? "").trim(),
      name: String(values.get("name") ?? "").trim(),
      description: String(values.get("description") ?? "").trim(),
    });
  }

  const columns: GridColDef<Department>[] = [
    { field: "code", headerName: "Code", width: 130 },
    { field: "name", headerName: "Name", flex: 1, minWidth: 160 },
    { field: "description", headerName: "Description", flex: 1, minWidth: 200 },
    { field: "active", headerName: "Status", width: 110,
      valueFormatter: (active: boolean) => active ? "Active" : "Inactive" },
  ];
  if (canUpdate || canStatus) {
    columns.push({
      field: "actions", headerName: "Actions", width: 190,
      renderCell: ({ row }) => (
        <>
          {canUpdate && <Button size="small" onClick={() => openEditor(row)}>Edit</Button>}
          {canStatus && <Button size="small" onClick={() => {
            setMessage("");
            updateStatus.reset();
            setStatusTarget(row);
          }}>{row.active ? "Deactivate" : "Activate"}</Button>}
        </>
      ),
    });
  }

  const current = editing === "new" ? null : editing;
  const statusAction = statusTarget?.active ? "Deactivate" : "Activate";

  return (
    <>
      <PageHeader title="Departments" actions={canCreate && (
        <Button variant="contained" onClick={() => openEditor("new")}>Add Department</Button>
      )} />
      <Stack spacing={2}>
        {message && <Alert severity="success" onClose={() => setMessage("")}>{message}</Alert>}
        {departments.isError && <Alert severity="error" action={
          <Button onClick={() => departments.refetch()}>Retry</Button>
        }>{getErrorMessage(departments.error)}</Alert>}
        {updateStatus.isError && <Alert severity="error">{getErrorMessage(updateStatus.error)}</Alert>}
        <Paper variant="outlined" sx={{ p: 2, minWidth: 0 }}>
          <TextField select label="Status" size="small" value={status} sx={{ mb: 2, minWidth: 160 }}
            onChange={(event) => {
              setStatus(event.target.value);
              setPagination((model) => ({ ...model, page: 0 }));
            }}>
            <MenuItem value="">All statuses</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </TextField>
          <DataGrid
            rows={departments.data?.content ?? []}
            columns={columns}
            rowCount={departments.data?.totalElements ?? 0}
            loading={departments.isFetching}
            paginationMode="server"
            paginationModel={pagination}
            onPaginationModelChange={setPagination}
            pageSizeOptions={[10, 20, 50, 100]}
            disableRowSelectionOnClick
            disableColumnSorting
            disableColumnFilter
            disableColumnMenu
            sx={{ height: 560 }}
          />
        </Paper>
      </Stack>
      {editing && (
        <Dialog open fullWidth maxWidth="sm" onClose={() => !save.isPending && setEditing(null)}>
          <form onSubmit={submit}>
            <DialogTitle>{current ? "Edit Department" : "Add Department"}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ pt: 1 }}>
                {save.isError && <Alert severity="error">{getErrorMessage(save.error)}</Alert>}
                <TextField label="Code" name="code" defaultValue={current?.code ?? ""}
                  disabled={!!current} required
                  slotProps={{ htmlInput: { pattern: "[A-Za-z0-9_\\-]{2,30}", maxLength: 30 } }} />
                <TextField label="Name" name="name" defaultValue={current?.name ?? ""} required
                  slotProps={{ htmlInput: { maxLength: 100, pattern: ".*\\S.*" } }} />
                <TextField label="Description" name="description" defaultValue={current?.description ?? ""}
                  multiline minRows={3} slotProps={{ htmlInput: { maxLength: 500 } }} />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button disabled={save.isPending} onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={save.isPending}>Save</Button>
            </DialogActions>
          </form>
        </Dialog>
      )}
      <ConfirmDialog
        open={!!statusTarget}
        title={`${statusAction} Department`}
        message={`${statusAction} ${statusTarget?.name ?? ""}?`}
        confirmLabel={statusAction}
        loading={updateStatus.isPending}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => {
          if (statusTarget) updateStatus.mutate(statusTarget, { onError: () => setStatusTarget(null) });
        }}
      />
    </>
  );
}
