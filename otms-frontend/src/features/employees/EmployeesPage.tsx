import { useState, type FormEvent } from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, TextField } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import PageHeader from "../../components/common/PageHeader";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { apiClient } from "../../services/apiClient";
import type { ApiResponse, PageResponse } from "../../types/api.types";
import { getErrorMessage } from "../../utils/errorUtils";
import { useAuth } from "../auth/hooks/useAuth";

interface Employee {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentId: number;
  departmentName: string;
  designation: string;
  joiningDate: string;
  email: string | null;
  phoneNumber: string | null;
  active: boolean;
}

interface DepartmentOption {
  id: number;
  name: string;
  code: string;
  active: boolean;
}

type Editor = { mode: "create" } | { mode: "edit" | "transfer"; employee: Employee };
const endpoint = "/employees";
const employeeKey = ["employees"];
const pageSizes = [10, 20, 50, 100];

export default function EmployeesPage() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN";
  const client = useQueryClient();
  const [pagination, setPagination] = useState({ page: 0, pageSize: 20 });
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [target, setTarget] = useState<Employee | null>(null);
  const [message, setMessage] = useState("");
  const resetPage = () => setPagination((model) => ({ ...model, page: 0 }));

  const employees = useQuery({
    queryKey: [...employeeKey, pagination, search, department, status],
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<PageResponse<Employee>>>(endpoint, {
      signal,
      params: {
        page: pagination.page, size: pagination.pageSize, sort: "id,desc",
        search: search.trim() || undefined,
        departmentId: department || undefined,
        active: status ? status === "active" : undefined,
      },
    })).data.data,
  });

  const departments = useQuery({
    queryKey: ["departments", "employee-options"],
    queryFn: async ({ signal }) => {
      const options: DepartmentOption[] = [];
      for (let page = 0; ; page += 1) {
        const { data } = await apiClient.get<ApiResponse<PageResponse<DepartmentOption>>>("/departments", {
          signal, params: { page, size: 100, sort: "id,asc" },
        });
        options.push(...data.data.content);
        if (data.data.last) return options;
      }
    },
  });

  const save = useMutation({
    mutationFn: async ({ operation, values }: { operation: Editor; values: FormData }) => {
      const get = (key: string) => String(values.get(key) ?? "").trim();
      const departmentId = Number(get("departmentId"));
      if (operation.mode === "transfer") {
        await apiClient.patch(`${endpoint}/${operation.employee.id}/department`, { departmentId });
        return "Employee transferred.";
      }
      const details = {
        fullName: get("fullName"), designation: get("designation"), joiningDate: get("joiningDate"),
        email: get("email") || null, phoneNumber: get("phoneNumber") || null,
      };
      if (operation.mode === "create") {
        await apiClient.post(endpoint, { ...details, departmentId, employeeCode: get("employeeCode") });
        return "Employee created.";
      }
      await apiClient.put(`${endpoint}/${operation.employee.id}`, details);
      return "Employee updated.";
    },
    onSuccess: async (result) => {
      setEditor(null);
      setMessage(result);
      resetPage();
      await client.invalidateQueries({ queryKey: employeeKey });
    },
  });

  const changeStatus = useMutation({
    mutationFn: (employee: Employee) => apiClient.patch(
      `${endpoint}/${employee.id}/status`, { active: !employee.active },
    ),
    onSuccess: async (_, employee) => {
      setMessage(employee.active ? "Employee deactivated." : "Employee activated.");
      resetPage();
      await client.invalidateQueries({ queryKey: employeeKey });
    },
    onSettled: () => setTarget(null),
  });

  function open(operation: Editor) {
    save.reset();
    setMessage("");
    setEditor(operation);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editor) save.mutate({ operation: editor, values: new FormData(event.currentTarget) });
  }

  const columns: GridColDef<Employee>[] = [
    { field: "employeeCode", headerName: "Code", width: 125 },
    { field: "fullName", headerName: "Full Name", flex: 1, minWidth: 170 },
    { field: "departmentName", headerName: "Department", flex: 1, minWidth: 160 },
    { field: "designation", headerName: "Designation", width: 145 },
    { field: "joiningDate", headerName: "Joining Date", width: 125 },
    { field: "active", headerName: "Status", width: 100,
      valueFormatter: (active: boolean) => active ? "Active" : "Inactive" },
  ];
  if (canManage) columns.push({
    field: "actions", headerName: "Actions", width: 235,
    renderCell: ({ row }) => (
      <>
        <Button size="small" onClick={() => open({ mode: "edit", employee: row })}>Edit</Button>
        <Button size="small" onClick={() => open({ mode: "transfer", employee: row })}>Transfer</Button>
        <Button size="small" onClick={() => {
          changeStatus.reset();
          setMessage("");
          setTarget(row);
        }}>{row.active ? "Deactivate" : "Activate"}</Button>
      </>
    ),
  });

  const current = editor && editor.mode !== "create" ? editor.employee : null;
  const choices = (departments.data ?? []).filter((option) => option.active && option.id !== current?.departmentId);
  const needsDepartment = editor?.mode === "create" || editor?.mode === "transfer";
  const action = target?.active ? "Deactivate" : "Activate";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format();

  return (
    <>
      <PageHeader title="Employees" actions={canManage &&
        <Button variant="contained" onClick={() => open({ mode: "create" })}>Add Employee</Button>} />
      <Stack spacing={2}>
        {message && <Alert severity="success" onClose={() => setMessage("")}>{message}</Alert>}
        {employees.isError && <Alert severity="error" action={
          <Button onClick={() => employees.refetch()}>Retry</Button>
        }>{getErrorMessage(employees.error)}</Alert>}
        {departments.isError && <Alert severity="error" action={
          <Button onClick={() => departments.refetch()}>Retry departments</Button>
        }>{getErrorMessage(departments.error)}</Alert>}
        {changeStatus.isError && <Alert severity="error">{getErrorMessage(changeStatus.error)}</Alert>}
        <Paper variant="outlined" sx={{ p: 2, minWidth: 0 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
            <TextField label="Search employees" size="small" value={search} sx={{ flex: 1 }}
              onChange={(event) => { setSearch(event.target.value); resetPage(); }} />
            <TextField select label="Department" size="small" value={department} sx={{ minWidth: 180 }}
              onChange={(event) => { setDepartment(event.target.value); resetPage(); }}>
              <MenuItem value="">All departments</MenuItem>
              {(departments.data ?? []).map((option) =>
                <MenuItem key={option.id} value={String(option.id)}>{option.name} ({option.code})</MenuItem>)}
            </TextField>
            <TextField select label="Status" size="small" value={status} sx={{ minWidth: 140 }}
              onChange={(event) => { setStatus(event.target.value); resetPage(); }}>
              <MenuItem value="">All statuses</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>
          </Stack>
          <DataGrid rows={employees.data?.content ?? []} columns={columns}
            rowCount={employees.data?.totalElements ?? 0} loading={employees.isFetching}
            paginationMode="server" paginationModel={pagination} onPaginationModelChange={setPagination}
            pageSizeOptions={pageSizes} disableColumnSorting disableColumnFilter disableColumnMenu
            disableRowSelectionOnClick sx={{ height: 560 }} />
        </Paper>
      </Stack>
      {editor && (
        <Dialog open fullWidth maxWidth="sm" onClose={() => !save.isPending && setEditor(null)}>
          <form onSubmit={submit}>
            <DialogTitle>{editor.mode === "create" ? "Add Employee" :
              editor.mode === "edit" ? "Edit Employee" : "Transfer Employee"}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ pt: 1 }}>
                {save.isError && <Alert severity="error">{getErrorMessage(save.error)}</Alert>}
                {editor.mode !== "transfer" && (
                  <>
                    <TextField label="Employee code" name="employeeCode" required disabled={!!current}
                      defaultValue={current?.employeeCode ?? ""}
                      slotProps={{ htmlInput: { pattern: "[A-Za-z0-9_\\-]{2,30}", maxLength: 30 } }} />
                    <TextField label="Full name" name="fullName" required defaultValue={current?.fullName ?? ""}
                      slotProps={{ htmlInput: { maxLength: 150, pattern: ".*\\S.*" } }} />
                    <TextField label="Designation" name="designation" required defaultValue={current?.designation ?? ""}
                      slotProps={{ htmlInput: { maxLength: 100, pattern: ".*\\S.*" } }} />
                    <TextField label="Joining date" name="joiningDate" type="date" required
                      defaultValue={current?.joiningDate ?? ""}
                      slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today } }} />
                    <TextField label="Phone number" name="phoneNumber" type="tel" defaultValue={current?.phoneNumber ?? ""}
                      slotProps={{ htmlInput: { pattern: "\\+?[0-9]{10,15}" } }} />
                    <TextField label="Email" name="email" type="email" defaultValue={current?.email ?? ""}
                      slotProps={{ htmlInput: { maxLength: 150 } }} />
                  </>
                )}
                {needsDepartment && (
                  <TextField select label="Department" name="departmentId" defaultValue="" required
                    disabled={!choices.length} helperText={choices.length ? undefined :
                      departments.isFetching ? "Loading departments…" : "No eligible active departments."}>
                    <MenuItem value="" disabled>Select a department</MenuItem>
                    {choices.map((option) =>
                      <MenuItem key={option.id} value={option.id}>{option.name} ({option.code})</MenuItem>)}
                  </TextField>
                )}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button disabled={save.isPending} onClick={() => setEditor(null)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={save.isPending || (needsDepartment && !choices.length)}>
                {editor.mode === "transfer" ? "Transfer" : "Save"}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      )}
      <ConfirmDialog open={!!target} title={`${action} Employee`}
        message={`${action} ${target?.fullName ?? ""}?`} confirmLabel={action}
        loading={changeStatus.isPending} onCancel={() => setTarget(null)}
        onConfirm={() => { if (target) changeStatus.mutate(target); }} />
    </>
  );
}
