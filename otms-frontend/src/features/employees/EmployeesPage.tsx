import { useState, type FormEvent } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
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
  departmentId: number | null;
  departmentName: string | null;
  designation: string | null;
  joiningDate: string | null;
  shiftName: string;
  shiftStartTime: string;
  shiftEndTime: string;
  overtimeGraceMinutes: number;
  monthlySalaryInr?: number | null;
  mainKariger: boolean;
  mainKarigerId: number | null;
  mainKarigerName: string | null;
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

interface EmployeeFilterOption {
  id: number;
  employeeCode: string;
  fullName: string;
  mainKariger: boolean;
  mainKarigerId: number | null;
}

type Editor = { mode: "create" } | { mode: "edit" | "transfer"; employee: Employee };
const endpoint = "/employees";
const employeeKey = ["employees"];
const pageSizes = [10, 20, 50, 100];

function isValidDepartmentId(
  value: string | number | null | undefined
): boolean {
  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0;
}


export default function EmployeesPage() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN";
  const client = useQueryClient();
  const [pagination, setPagination] = useState({ page: 0, pageSize: 20 });
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [mainKarigerFilter, setMainKarigerFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [status, setStatus] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importDepartment, setImportDepartment] = useState("");
  const [importResult, setImportResult] = useState<{ created: number; skipped: number; warnings: string[] } | null>(null);
  const [mainDepartment, setMainDepartment] = useState("");
  const [isMainKariger, setIsMainKariger] = useState(false);
  const [target, setTarget] = useState<Employee | null>(null);
  const [message, setMessage] = useState("");
  const resetPage = () => setPagination((model) => ({ ...model, page: 0 }));

  const employees = useQuery({
    queryKey: [...employeeKey, pagination, search, department, mainKarigerFilter, employeeFilter, status],
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<PageResponse<Employee>>>(endpoint, {
      signal,
      params: {
        page: pagination.page, size: pagination.pageSize, sort: "id,desc",
        search: search.trim() || undefined,
        departmentId: department || undefined,
        mainKarigerId: mainKarigerFilter || undefined,
        employeeId: employeeFilter || undefined,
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

  const mainKarigers = useQuery({
    queryKey: ["employees", "main-karigers", mainDepartment],
    enabled:
      isValidDepartmentId(mainDepartment) &&
      !!editor && editor.mode !== "transfer",
    queryFn: async ({ signal }) => {
      if (!isValidDepartmentId(mainDepartment)) {
        return [];
      }
      const response = await apiClient.get<ApiResponse<Employee[]>>(
        "/employees/main-karigers",
        {
          signal, params: {
            departmentId: Number(mainDepartment),
          },
        }
      );
      return response.data.data;
    },
  });

  const filterMainKarigers = useQuery({
    queryKey: ["employees", "filter-main-karigers", department],
    enabled: isValidDepartmentId(department),
    queryFn: async ({ signal }) => {
      if (!isValidDepartmentId(department)) {
        return [];
      }
      const response = await apiClient.get<ApiResponse<Employee[]>>(
        "/employees/main-karigers",
        {
          signal, params: {
            departmentId: Number(department),

          },
        }
      );
      return response.data.data;
    },
  });

  const filterEmployees = useQuery({
    queryKey: ["employees", "filter-options", department, mainKarigerFilter,],
    enabled: isValidDepartmentId(department),
    queryFn: async ({ signal }) => {
      if (!isValidDepartmentId(department)) {
        return [];
      }
      const response = await apiClient.get<
        ApiResponse<EmployeeFilterOption[]>
      >("/employees/filter-options", {
        signal, params: {
          departmentId: Number(department),
          mainKarigerId: mainKarigerFilter || undefined,
        },
      });
      return response.data.data;
    },
  });


  const importEmployees = useMutation({
    mutationFn: async () => {
      if (!importFile || !importDepartment) throw new Error("Select a department and Excel file.");
      const form = new FormData();
      form.append("departmentId", importDepartment);
      form.append("file", importFile);
      const response = await apiClient.post<ApiResponse<{ created: number; skipped: number; warnings: string[] }>>(
        "/employees/import", form,
      );
      return response.data.data;
    },
    onSuccess: async (result) => {
      setImportResult(result);
      setMessage(`Imported ${result.created} employees; skipped ${result.skipped}.`);
      resetPage();
      await client.invalidateQueries({ queryKey: employeeKey });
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
        fullName: get("fullName"), designation: get("designation") || null, joiningDate: get("joiningDate") || null,
        email: get("email") || null, phoneNumber: get("phoneNumber") || null,
        mainKariger: get("mainKariger") === "true",
        mainKarigerId: get("mainKarigerId") ? Number(get("mainKarigerId")) : null,
        overtimeGraceMinutes: Number(get("overtimeGraceMinutes")),
        monthlySalaryInr: get("monthlySalaryInr") ? Number(get("monthlySalaryInr")) : null,
      };
      if (operation.mode === "create") {
        await apiClient.post(endpoint, [{ ...details, departmentId, employeeCode: get("employeeCode") }]);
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
    const departmentId = operation.mode == "edit" ? operation.employee.departmentId : null;
    if (
      (operation.mode === "create" ||
        operation.mode === "transfer") &&
      isValidDepartmentId(departmentId)
    ) {
      throw new Error("please select a valid department.");
    }
    setMainDepartment(operation.mode === "create" ? "" : String(operation.employee.departmentId));
    setIsMainKariger(operation.mode === "create" ? false : operation.employee.mainKariger);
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
    {
      field: "shiftName", headerName: "Shift", width: 175,
      valueGetter: (_, row) => `${row.shiftName} (${row.shiftStartTime.slice(0, 5)}–${row.shiftEndTime.slice(0, 5)})`
    },
    { field: "overtimeGraceMinutes", headerName: "OT Grace (min)", width: 140 },
    {
      field: "monthlySalaryInr", headerName: "Monthly Salary (INR)", width: 175,
      valueFormatter: (value: number | null | undefined) => value == null ? "Not set" :
        new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value)
    },
    {
      field: "mainKarigerName", headerName: "Main Kariger", width: 175,
      valueGetter: (_, row) => row.mainKariger ? "Self" : row.mainKarigerName ?? "Unassigned"
    },
    {
      field: "active", headerName: "Status", width: 100,
      valueFormatter: (active: boolean) => active ? "Active" : "Inactive"
    },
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
      <PageHeader title="Employees" actions={canManage && <Stack direction="row" spacing={1}>
        <Button variant="outlined" onClick={() => { importEmployees.reset(); setImportResult(null); setImportOpen(true); }}>Import Excel</Button>
        <Button variant="contained" onClick={() => open({ mode: "create" })}>Add Employee</Button>
      </Stack>} />
      <Stack spacing={2}>
        {message && <Alert severity="success" onClose={() => setMessage("")}>{message}</Alert>}
        {employees.isError && <Alert severity="error" action={
          <Button onClick={() => employees.refetch()}>Retry</Button>
        }>{getErrorMessage(employees.error)}</Alert>}
        {departments.isError && <Alert severity="error" action={
          <Button onClick={() => departments.refetch()}>Retry departments</Button>
        }>{getErrorMessage(departments.error)}</Alert>}
        {filterMainKarigers.isError && <Alert severity="error" action={
          <Button onClick={() => filterMainKarigers.refetch()}>Retry</Button>
        }>Could not load Main Karigers: {getErrorMessage(filterMainKarigers.error)}</Alert>}
        {filterEmployees.isError && <Alert severity="error" action={
          <Button onClick={() => filterEmployees.refetch()}>Retry</Button>
        }>Could not load employee choices: {getErrorMessage(filterEmployees.error)}</Alert>}
        {changeStatus.isError && <Alert severity="error">{getErrorMessage(changeStatus.error)}</Alert>}
        <Paper variant="outlined" sx={{ p: 2, minWidth: 0 }}>
          <Stack spacing={2} sx={{ mb: 2 }}>
            <TextField label="Search by code, name, or designation" size="small" value={search}
              fullWidth sx={{ minWidth: 0 }}
              onChange={(event) => { setSearch(event.target.value); resetPage(); }} />
            <Box sx={{
              display: "grid", gridTemplateColumns: {
                xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))",
                lg: "repeat(4, minmax(0, 1fr))",
              }, gap: 2
            }}>
              <TextField select label="Department" size="small" value={department} fullWidth
                onChange={(event) => {
                  setDepartment(event.target.value);
                  setMainKarigerFilter("");
                  setEmployeeFilter("");
                  resetPage();
                }}>
                <MenuItem value="">All departments</MenuItem>
                {(departments.data ?? []).map((option) =>
                  <MenuItem key={option.id} value={String(option.id)}>{option.name} ({option.code})</MenuItem>)}
              </TextField>
              <TextField select label="Main Kariger" size="small" value={mainKarigerFilter} fullWidth
                disabled={!department || filterMainKarigers.isFetching}
                onChange={(event) => { setMainKarigerFilter(event.target.value); setEmployeeFilter(""); resetPage(); }}>
                <MenuItem value="">All Main Karigers</MenuItem>
                {(filterMainKarigers.data ?? []).map((item) =>
                  <MenuItem key={item.id} value={String(item.id)}>{item.fullName} ({item.employeeCode})</MenuItem>)}
              </TextField>
              <TextField select label="Employee" size="small" value={employeeFilter} fullWidth
                disabled={!department || filterEmployees.isFetching}
                onChange={(event) => { setEmployeeFilter(event.target.value); resetPage(); }}>
                <MenuItem value="">All employees</MenuItem>
                {(filterEmployees.data ?? []).map((item) =>
                  <MenuItem key={item.id} value={String(item.id)}>{item.fullName} ({item.employeeCode})</MenuItem>)}
              </TextField>
              <TextField select label="Status" size="small" value={status} fullWidth
                onChange={(event) => { setStatus(event.target.value); resetPage(); }}>
                <MenuItem value="">All statuses</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </TextField>
            </Box>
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
                    <TextField label="Designation" name="designation" defaultValue={current?.designation ?? ""}
                      slotProps={{ htmlInput: { maxLength: 100 } }} />
                    <TextField label="Joining date" name="joiningDate" type="date"
                      defaultValue={current?.joiningDate ?? ""}
                      slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today } }} />
                    <TextField select label="Main Kariger status" name="mainKariger" value={isMainKariger ? "true" : "false"}
                      onChange={(event) => setIsMainKariger(event.target.value === "true")}>
                        disabled = {!isValidDepartmentId(mainDepartment)}
                      <MenuItem value="false">Assigned to a Main Kariger</MenuItem>
                      <MenuItem value="true">Is a Main Kariger</MenuItem>
                    </TextField> {!isMainKariger && (<TextField select label="Assign to Main Kariger" name="mainKarigerId"
                      defaultValue={isValidDepartmentId(mainDepartment) ? current?.mainKarigerId ?? "" : ""}
                      key={`${current?.id ?? "new"}-${mainDepartment}`}
                      disabled={!isValidDepartmentId(mainDepartment) || mainKarigers.isFetching}>
                      <MenuItem value="">Unassigned</MenuItem>
                      {(mainKarigers.data ?? []).filter((item) => item.id !== current?.id)
                        .map((item) => (<MenuItem key={item.id} value={item.id}>  {item.fullName} ({item.employeeCode}) </MenuItem>
                        ))}
                    </TextField>
                    )}
                    <Typography variant="body2" color="text.secondary">Default shift: General shift (09:00–19:00)</Typography>
                    <TextField label="OT grace period (minutes)" name="overtimeGraceMinutes" type="number" required
                      defaultValue={current?.overtimeGraceMinutes ?? 60}
                      helperText="Time after the shift ends before this employee qualifies for OT."
                      slotProps={{ htmlInput: { min: 0, max: 1440, step: 1 } }} />
                    <TextField label="Monthly salary (INR)" name="monthlySalaryInr" type="number"
                      defaultValue={current?.monthlySalaryInr ?? ""}
                      slotProps={{ htmlInput: { min: 0, max: 9999999999.99, step: "0.01" } }} />
                    <TextField label="Phone number" name="phoneNumber" type="tel" defaultValue={current?.phoneNumber ?? ""}
                      slotProps={{ htmlInput: { pattern: "\\+?[0-9]{10,15}" } }} />
                    <TextField label="Email" name="email" type="email" defaultValue={current?.email ?? ""}
                      slotProps={{ htmlInput: { maxLength: 150 } }} />
                  </>
                )}
                {needsDepartment && (
                  <TextField select label="Department" name="departmentId" defaultValue="" required
                    onChange={(event) => setMainDepartment(String(event.target.value))}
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
      <Dialog open={importOpen} fullWidth maxWidth="sm" onClose={() => !importEmployees.isPending && setImportOpen(false)}>
        <DialogTitle>Import employees from Excel</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2">Uses Sheet1: Punch No, Main Kariger, and Kariger Name. Repeated monthly rows are imported once per Punch No. Missing names and ambiguous assignments are reported.</Typography>
            {importEmployees.isError && <Alert severity="error">{getErrorMessage(importEmployees.error)}</Alert>}
            {importResult && <Alert severity="success">Created {importResult.created} employees; skipped {importResult.skipped}.</Alert>}
            {!!importResult?.warnings.length && <Paper variant="outlined" sx={{ p: 2, maxHeight: 240, overflow: "auto" }}>
              <Typography variant="subtitle2">Items needing review ({importResult.warnings.length})</Typography>
              {importResult.warnings.map((warning, index) =>
                <Typography key={index} variant="body2">{warning}</Typography>)}
            </Paper>}
            <TextField select label="Department" value={importDepartment}
              onChange={(event) => setImportDepartment(String(event.target.value))}>
              {(departments.data ?? []).filter((item) => item.active).map((item) =>
                <MenuItem key={item.id} value={String(item.id)}>{item.name} ({item.code})</MenuItem>)}
            </TextField>
            <Button component="label" variant="outlined">
              {importFile?.name ?? "Choose .xlsx file"}
              <input hidden type="file" accept=".xlsx" onChange={(event) => setImportFile(event.target.files?.[0] ?? null)} />
            </Button>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={importEmployees.isPending} onClick={() => setImportOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={importEmployees.isPending || !importFile || !importDepartment}
            onClick={() => importEmployees.mutate()}>Import</Button>
        </DialogActions>
      </Dialog>
      <ConfirmDialog open={!!target} title={`${action} Employee`}
        message={`${action} ${target?.fullName ?? ""}?`} confirmLabel={action}
        loading={changeStatus.isPending} onCancel={() => setTarget(null)}
        onConfirm={() => { if (target) changeStatus.mutate(target); }} />
    </>
  );
}
