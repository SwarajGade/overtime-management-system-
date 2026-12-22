import { useState, type FormEvent } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { DataGrid, type GridColDef, type GridColumnVisibilityModel, } from "@mui/x-data-grid";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import PageHeader from "../../components/common/PageHeader";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { apiClient } from "../../services/apiClient";
import type { ApiResponse, PageResponse } from "../../types/api.types";
import { getErrorMessage } from "../../utils/errorUtils";
import { useAccess } from "../auth/hooks/useAccess";

interface Employee {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentId: number;
  departmentName: string;
  designation: string;
  workType: string | null;
  joiningDate: string;
  shiftId: number;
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
interface EmployeeDesignation { id: number; name: string; active: boolean }
interface EmployeeShift { id: number; code: string; name: string; startTime: string; endTime: string; active: boolean }

type Editor = { mode: "create" } | { mode: "edit" | "transfer"; employee: Employee };
const endpoint = "/employees";
const employeeKey = ["employees"];
const pageSizes = [10, 20, 50, 100];
const workTypes = ["Ghat", "Tzeira", "Buffing", "Teans", "Bandini", "Stone", "Stone Entry", "Stone Sorting", "Stone Minusing"];
const isKarigerDesignation = (value: string) => ["Kariger", "Main Kariger", "Sub Kariger"].includes(value);
const employeeSelectMenuProps = {
  slotProps: { paper: { sx: { maxHeight: 240, overflowY: "auto" as const, "& .MuiMenuItem-root": { minHeight: 36 } } } },
};

export default function EmployeesPage() {
  const access = useAccess();
  const has = (permission: string): boolean => access.data?.permissions.includes(permission) ?? false;
  const canCreate = has("EMPLOYEE_CREATE");
  const canUpdate = has("EMPLOYEE_UPDATE");
  const canViewSalary = has("EMPLOYEE_SALARY_VIEW");
  const canTransfer = has("EMPLOYEE_TRANSFER");
  const canStatus = has("EMPLOYEE_STATUS_UPDATE");
  const canImport = has("EMPLOYEE_IMPORT");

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
  const [designation, setDesignation] = useState("");
  const [designationsOpen, setDesignationsOpen] = useState(false);
  const [newDesignation, setNewDesignation] = useState("");
  const [shiftsOpen, setShiftsOpen] = useState(false);
  const [shiftEditor, setShiftEditor] = useState<EmployeeShift | null>(null);
  const [shiftCode, setShiftCode] = useState("");
  const [shiftName, setShiftName] = useState("");
  const [shiftStart, setShiftStart] = useState("09:00");
  const [shiftEnd, setShiftEnd] = useState("19:00");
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

  const designations = useQuery({
    queryKey: ["employee-designations"],
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<EmployeeDesignation[]>>(
      "/employee-designations", { signal })).data.data,
  });
  const shifts = useQuery({
    queryKey: ["employee-shifts"],
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<EmployeeShift[]>>(
      "/employee-shifts", { signal })).data.data,
  });
  const saveShift = useMutation({
    mutationFn: async () => {
      const details = { name: shiftName.trim(), startTime: shiftStart, endTime: shiftEnd };
      if (shiftEditor) await apiClient.put(`/employee-shifts/${shiftEditor.id}`, details);
      else await apiClient.post("/employee-shifts", { code: shiftCode.trim(), ...details });
    },
    onSuccess: async () => {
      setShiftEditor(null); setShiftCode(""); setShiftName("");
      await client.invalidateQueries({ queryKey: ["employee-shifts"] });
      await client.invalidateQueries({ queryKey: employeeKey });
    },
  });
  const changeShiftStatus = useMutation({
    mutationFn: async (item: EmployeeShift) => apiClient.patch(
      `/employee-shifts/${item.id}/status`, { active: !item.active }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["employee-shifts"] }),
  });
  const addDesignation = useMutation({
    mutationFn: async (name: string) => apiClient.post("/employee-designations", { name }),
    onSuccess: async () => {
      setNewDesignation("");
      await client.invalidateQueries({ queryKey: ["employee-designations"] });
    },
  });
  const changeDesignationStatus = useMutation({
    mutationFn: async (item: EmployeeDesignation) => apiClient.patch(
      `/employee-designations/${item.id}/status`, { active: !item.active }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ["employee-designations"] }),
  });

  const mainKarigers = useQuery({
    queryKey: ["employees", "main-karigers", mainDepartment],
    enabled: !!mainDepartment && !!editor && editor.mode !== "transfer",
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<Employee[]>>(
      "/employees/main-karigers", { signal, params: { departmentId: mainDepartment } },
    )).data.data,
  });

  const filterMainKarigers = useQuery({
    queryKey: ["employees", "filter-main-karigers", department],
    enabled: !!department,
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<Employee[]>>(
      "/employees/main-karigers", { signal, params: { departmentId: department } },
    )).data.data,
  });

  const filterEmployees = useQuery({
    queryKey: ["employees", "filter-options", department, mainKarigerFilter],
    enabled: !!department,
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<EmployeeFilterOption[]>>(
      "/employees/filter-options", {
      signal, params: {
        departmentId: department,
        mainKarigerId: mainKarigerFilter || undefined,
      }
    },
    )).data.data,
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
        fullName: get("fullName"), designation: get("designation") || null,
        workType: get("workType") || null, joiningDate: get("joiningDate") || null,
        email: get("email") || null, phoneNumber: get("phoneNumber") || null,
        mainKariger: get("mainKariger") === "true",
        mainKarigerId: get("mainKarigerId") ? Number(get("mainKarigerId")) : null,
        shiftId: get("shiftId") ? Number(get("shiftId")) : null,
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
    setMainDepartment(operation.mode === "create" ? "" : String(operation.employee.departmentId));
    setIsMainKariger(operation.mode === "create" ? false : operation.employee.mainKariger);
    setDesignation(operation.mode === "create" ? "" : operation.employee.designation ?? "");
    setEditor(operation);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editor) save.mutate({ operation: editor, values: new FormData(event.currentTarget) });
  }

  const columns: GridColDef<Employee>[] = [
    { field: "employeeCode", headerName: "Code", width: 125 },
    { field: "fullName", headerName: "Full Name", flex: 1, minWidth: 170 },
    {
      field: "active", headerName: "Status", width: 100,
      valueFormatter: (active: boolean) => active ? "Active" : "Inactive"
    },
    { field: "departmentName", headerName: "Department", flex: 1, minWidth: 160 },
    { field: "designation", headerName: "Designation", width: 145 },
    { field: "workType", headerName: "Work Type", width: 150 },
    { field: "joiningDate", headerName: "Joining Date", width: 125 },
    {
      field: "shiftName", headerName: "Shift", width: 175,
      valueGetter: (_, row) => `${row.shiftName} (${row.shiftStartTime.slice(0, 5)}–${row.shiftEndTime.slice(0, 5)})`
    },
    {
      field: "overtimeGraceMinutes", headerName: "OT Grace (minutes)", width: 155,
    },
    {
      field: "mainKarigerName", headerName: "Main Kariger", width: 175,
      valueGetter: (_, row) => row.mainKariger ? "Self" : row.mainKarigerName ?? "Unassigned"
    },
  ];
  if (canViewSalary) columns.push({
    field: "monthlySalaryInr", headerName: "Monthly Salary (INR)", width: 175,
    valueFormatter: (value: number | null | undefined) => value == null ? "Not set" :
      new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value)
  });
  // if (canManage) columns.push({
  if (canUpdate || canTransfer || canStatus) columns.push({
    field: "actions", headerName: "Actions", width: 235,
    renderCell: ({ row }) => (
      <>
        {canUpdate && <Button size="small" onClick={() => open({ mode: "edit", employee: row })}>Edit</Button>}
        {canTransfer && <Button size="small" onClick={() => open({ mode: "transfer", employee: row })}>Transfer</Button>}
        {canStatus && <Button size="small" onClick={() => {
          changeStatus.reset();
          setMessage("");
          setTarget(row);
        }}>{row.active ? "Deactivate" : "Activate"}</Button>}
      </>
    ),
  });
  const [columnVisibility, setColumnVisibility] =
    useState<GridColumnVisibilityModel>(() => {
      try {
        const saved = localStorage.getItem("employees.columnVisibility");
        return saved ? JSON.parse(saved) : {};
      } catch {
        return {};
      }
    });
  const current = editor && editor.mode !== "create" ? editor.employee : null;
  const choices = (departments.data ?? []).filter((option) => option.active && option.id !== current?.departmentId);
  const needsDepartment = editor?.mode === "create" || editor?.mode === "transfer";
  const action = target?.active ? "Deactivate" : "Activate";
  const designationSearch = newDesignation.trim().toLocaleLowerCase();
  const matchingDesignations = (designations.data ?? []).filter((item) =>
    item.name.toLocaleLowerCase().includes(designationSearch));
  const designationExists = matchingDesignations.some((item) =>
    item.name.toLocaleLowerCase() === designationSearch);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format();

  return (
    <>
      <PageHeader title="Employees" actions={(canCreate || canImport || canUpdate) && <Stack direction="row" spacing={1}>
        {canUpdate && <Button variant="outlined" onClick={() => setDesignationsOpen(true)}>Manage Designations</Button>}
        {canUpdate && <Button variant="outlined" onClick={() => setShiftsOpen(true)}>Manage Shifts</Button>}
        {canImport && <Button variant="outlined" onClick={() => { importEmployees.reset(); setImportResult(null); setImportOpen(true); }}>Import Excel</Button>}
        {canCreate && <Button variant="contained" onClick={() => open({ mode: "create" })}>Add Employee</Button>}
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
                slotProps={{
                  inputLabel: { shrink: true }, select: {
                    displayEmpty: true, renderValue: (value) =>
                      (departments.data ?? []).find((item) => String(item.id) === value)?.name ?? "All departments",
                    MenuProps: employeeSelectMenuProps
                  }
                }}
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
                slotProps={{
                  inputLabel: { shrink: true }, select: {
                    displayEmpty: true, renderValue: (value) => {
                      const item = (filterMainKarigers.data ?? []).find((option) => String(option.id) === value);
                      return item ? `${item.fullName} (${item.employeeCode})` : "All Main Karigers";
                    }, MenuProps: employeeSelectMenuProps
                  }
                }}
                disabled={!department || filterMainKarigers.isFetching}
                onChange={(event) => { setMainKarigerFilter(event.target.value); setEmployeeFilter(""); resetPage(); }}>
                <MenuItem value="">All Main Karigers</MenuItem>
                {(filterMainKarigers.data ?? []).map((item) =>
                  <MenuItem key={item.id} value={String(item.id)}>{item.fullName} ({item.employeeCode})</MenuItem>)}
              </TextField>
              <TextField select label="Employee" size="small" value={employeeFilter} fullWidth
                slotProps={{
                  inputLabel: { shrink: true }, select: {
                    displayEmpty: true, renderValue: (value) => {
                      const item = (filterEmployees.data ?? []).find((option) => String(option.id) === value);
                      return item ? `${item.fullName} (${item.employeeCode})` : "All employees";
                    }, MenuProps: employeeSelectMenuProps
                  }
                }}
                disabled={!department || filterEmployees.isFetching}
                onChange={(event) => { setEmployeeFilter(event.target.value); resetPage(); }}>
                <MenuItem value="">All employees</MenuItem>
                {(filterEmployees.data ?? []).map((item) =>
                  <MenuItem key={item.id} value={String(item.id)}>{item.fullName} ({item.employeeCode})</MenuItem>)}
              </TextField>
              <TextField select label="Status" size="small" value={status} fullWidth
                slotProps={{
                  inputLabel: { shrink: true }, select: {
                    displayEmpty: true, renderValue: (value) =>
                      value === "active" ? "Active" : value === "inactive" ? "Inactive" : "All statuses",
                    MenuProps: employeeSelectMenuProps
                  }
                }}
                onChange={(event) => { setStatus(event.target.value); resetPage(); }}>
                <MenuItem value="">All statuses</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </TextField>
            </Box>
          </Stack>
          <DataGrid rows={employees.data?.content ?? []} columns={columns}
            showToolbar
            columnVisibilityModel={columnVisibility}
            onColumnVisibilityModelChange={(model) => {
              setColumnVisibility(model);
              localStorage.setItem("employees.columnVisibility", JSON.stringify(model));
            }}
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
                    <TextField select label="Designation" name="designation" value={designation}
                      slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true, renderValue: (value) => String(value || "Not available"), MenuProps: employeeSelectMenuProps } }}
                      onChange={(event) => { setDesignation(event.target.value); setIsMainKariger(false); }}>
                      <MenuItem value="">Not available</MenuItem>
                      {(designations.data ?? []).filter((item) => item.active).map((item) =>
                        <MenuItem key={item.id} value={item.name}>{item.name}</MenuItem>)}
                      {designation && !(designations.data ?? []).some((item) => item.active && item.name === designation) &&
                        <MenuItem value={designation}>{designation}</MenuItem>}
                    </TextField>
                    {isKarigerDesignation(designation) &&
                      <TextField select label="Work type" name="workType" defaultValue={current?.workType ?? ""}
                        slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true, renderValue: (value) => String(value || "Not available"), MenuProps: employeeSelectMenuProps } }}>
                        <MenuItem value="">Not available</MenuItem>
                        {workTypes.map(type => <MenuItem key={type} value={type}>{type}</MenuItem>)}
                        {current?.workType && !workTypes.includes(current.workType) &&
                          <MenuItem value={current.workType}>{current.workType}</MenuItem>}
                      </TextField>}
                    <TextField label="Joining date (optional)" name="joiningDate" type="date"
                      defaultValue={current?.joiningDate ?? ""}
                      slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today } }} />
                    {isKarigerDesignation(designation) &&
                      <TextField select label="Kariger type" name="mainKariger" value={isMainKariger ? "true" : "false"}
                        onChange={(event) => setIsMainKariger(event.target.value === "true")}>
                        <MenuItem value="true">Main Kariger</MenuItem>
                        <MenuItem value="false">Sub Kariger</MenuItem>
                      </TextField>}
                    {isKarigerDesignation(designation) && !isMainKariger && <TextField select label="Assign to Main Kariger" name="mainKarigerId"
                      defaultValue={current?.mainKarigerId ?? ""} key={`${current?.id ?? "new"}-${mainDepartment}`}>
                      <MenuItem value="">Unassigned</MenuItem>
                      {(mainKarigers.data ?? []).filter((item) => item.id !== current?.id).map((item) =>
                        <MenuItem key={item.id} value={item.id}>{item.fullName} ({item.employeeCode})</MenuItem>)}
                    </TextField>}
                    <TextField select label="Shift" name="shiftId" defaultValue={current?.shiftId ??
                      shifts.data?.find((item) => item.code === "GENERAL")?.id ?? ""}
                      key={`${current?.id ?? "new"}-${shifts.data?.length ?? 0}`}
                      helperText="Choose an active shift. General shift is the default.">
                      {(shifts.data ?? []).filter((item) => item.active || item.id === current?.shiftId)
                        .map((item) => <MenuItem key={item.id} value={item.id}>
                          {item.name} ({item.startTime.slice(0, 5)}–{item.endTime.slice(0, 5)})
                          {!item.active && " · Inactive"}
                        </MenuItem>)}
                    </TextField>
                    <TextField label="OT grace period (minutes)" name="overtimeGraceMinutes" type="number" required
                      defaultValue={current?.overtimeGraceMinutes ?? 60}
                      helperText="Time after the shift ends before this employee qualifies for OT."
                      slotProps={{ htmlInput: { min: 0, max: 1440, step: 1 } }} />
                    {canViewSalary && <TextField label="Monthly salary (INR)" name="monthlySalaryInr" type="number"
                      defaultValue={current?.monthlySalaryInr ?? ""}
                      slotProps={{ htmlInput: { min: 0, max: 9999999999.99, step: "0.01" } }} />}
                    <TextField label="Phone number (optional)" name="phoneNumber" type="tel" defaultValue={current?.phoneNumber ?? ""}
                      slotProps={{ htmlInput: { pattern: "\\+?[0-9]{10,15}" } }} />
                    <TextField label="Email (optional)" name="email" type="email" defaultValue={current?.email ?? ""}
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
      <Dialog open={designationsOpen} fullWidth maxWidth="sm" onClose={() => setDesignationsOpen(false)}>
        <DialogTitle>Manage Designations</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Inactive designations remain on existing employee records but cannot be selected for new employees.
            </Typography>
            {designations.isError && <Alert severity="error">{getErrorMessage(designations.error)}</Alert>}
            {addDesignation.isError && <Alert severity="error">{getErrorMessage(addDesignation.error)}</Alert>}
            {changeDesignationStatus.isError && <Alert severity="error">{getErrorMessage(changeDesignationStatus.error)}</Alert>}
            <Stack direction="row" spacing={1}>
              <TextField label="Designation" size="small" fullWidth value={newDesignation}
                onChange={(event) => setNewDesignation(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 100 } }} />
              <Button variant="contained" disabled={!newDesignation.trim() || designationExists || addDesignation.isPending}
                onClick={() => addDesignation.mutate(newDesignation.trim())}>Add</Button>
            </Stack>
            {designationExists && <Typography variant="body2" color="text.secondary">Designation already exists.</Typography>}
            <Stack spacing={1} sx={{ maxHeight: 320, overflowY: "auto" }}>
              {matchingDesignations.map((item) => <Stack key={item.id} direction="row"
                sx={{ alignItems: "center", justifyContent: "space-between" }} spacing={1}>
                <Typography>{item.name}</Typography>
                <Button size="small" disabled={changeDesignationStatus.isPending}
                  onClick={() => changeDesignationStatus.mutate(item)}>
                  {item.active ? "Deactivate" : "Activate"}
                </Button>
              </Stack>)}
              {!matchingDesignations.length && <Typography variant="body2" color="text.secondary">
                No matching designation. Use Add to create it.
              </Typography>}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions><Button onClick={() => setDesignationsOpen(false)}>Close</Button></DialogActions>
      </Dialog>
      <Dialog open={shiftsOpen} fullWidth maxWidth="sm" onClose={() => setShiftsOpen(false)}>
        <DialogTitle>Manage Shifts</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Updating a shift changes its times for employees already assigned to it.
            </Typography>
            {shifts.isError && <Alert severity="error">{getErrorMessage(shifts.error)}</Alert>}
            {saveShift.isError && <Alert severity="error">{getErrorMessage(saveShift.error)}</Alert>}
            {changeShiftStatus.isError && <Alert severity="error">{getErrorMessage(changeShiftStatus.error)}</Alert>}
            <Stack direction="row" spacing={1}>
              <TextField label="Shift code" size="small" value={shiftEditor?.code ?? shiftCode}
                disabled={!!shiftEditor} onChange={(event) => setShiftCode(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 30 } }} />
              <TextField label="Shift name" size="small" fullWidth value={shiftName}
                onChange={(event) => setShiftName(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 100 } }} />
            </Stack>
            <Stack direction="row" spacing={1}>
              <TextField label="Start time" type="time" size="small" fullWidth value={shiftStart}
                slotProps={{ inputLabel: { shrink: true } }} onChange={(event) => setShiftStart(event.target.value)} />
              <TextField label="End time" type="time" size="small" fullWidth value={shiftEnd}
                slotProps={{ inputLabel: { shrink: true } }} onChange={(event) => setShiftEnd(event.target.value)} />
            </Stack>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" disabled={!shiftName.trim() || (!shiftEditor && !shiftCode.trim()) ||
                !shiftStart || !shiftEnd || shiftStart === shiftEnd || saveShift.isPending}
                onClick={() => saveShift.mutate()}>{shiftEditor ? "Save Changes" : "Add Shift"}</Button>
              {shiftEditor && <Button onClick={() => { setShiftEditor(null); setShiftCode(""); setShiftName(""); }}>
                Cancel Edit</Button>}
            </Stack>
            <Stack spacing={1} sx={{ maxHeight: 300, overflowY: "auto" }}>
              {(shifts.data ?? []).map((item) => <Stack key={item.id} direction="row" spacing={1}
                sx={{ alignItems: "center", justifyContent: "space-between" }}>
                <Typography>{item.name} ({item.startTime.slice(0, 5)}–{item.endTime.slice(0, 5)})
                  {!item.active && " · Inactive"}</Typography>
                <Stack direction="row" spacing={0.5}>
                  <Button size="small" onClick={() => {
                    setShiftEditor(item); setShiftName(item.name);
                    setShiftStart(item.startTime.slice(0, 5)); setShiftEnd(item.endTime.slice(0, 5));
                  }}>Edit</Button>
                  <Button size="small" disabled={item.code === "GENERAL" || changeShiftStatus.isPending}
                    onClick={() => changeShiftStatus.mutate(item)}>
                    {item.active ? "Deactivate" : "Activate"}</Button>
                </Stack>
              </Stack>)}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions><Button onClick={() => setShiftsOpen(false)}>Close</Button></DialogActions>
      </Dialog>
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
