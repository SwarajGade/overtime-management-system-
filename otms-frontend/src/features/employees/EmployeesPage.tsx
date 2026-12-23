import { Alert, Box, Button, MenuItem, Paper, Stack, TextField } from "@mui/material";
import { DataGrid, type GridColDef, type GridColumnVisibilityModel, } from "@mui/x-data-grid";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import PageHeader from "../../components/common/PageHeader";
import { apiClient } from "../../services/apiClient";
import type { ApiResponse, PageResponse } from "../../types/api.types";
import { getErrorMessage } from "../../utils/errorUtils";
import { useAccess } from "../auth/hooks/useAccess";
import EmployeeEditorDialog from "./components/EmployeeEditorDialog";
import ImportEmployeesDialog from "./components/ImportEmployeesDialog";
import ManageDesignationsDialog from "./components/ManageDesignationsDialog";
import ManageShiftsDialog from "./components/ManageShiftsDialog";

export interface Employee {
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

export interface DepartmentOption {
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
export interface EmployeeDesignation { id: number; name: string; active: boolean }
export interface EmployeeShift { id: number; code: string; name: string; startTime: string; endTime: string; active: boolean }

export type Editor = { mode: "create" } | { mode: "edit" | "transfer"; employee: Employee };
const endpoint = "/employees";
const employeeKey = ["employees"];
const pageSizes = [10, 20, 50, 100];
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

  // const departments = useQuery({
  //   queryKey: ["departments", "employee-options"],
  //   queryFn: async ({ signal }) => {
  //     const options: DepartmentOption[] = [];
  //     for (let page = 0; ; page += 1) {
  //       const { data } = await apiClient.get<ApiResponse<PageResponse<DepartmentOption>>>("/departments", {
  //         signal, params: { page, size: 100, sort: "id,asc" },
  //       });
  //       options.push(...data.data.content);
  //       if (data.data.last) return options;
  //     }
  //   },
  // });

  const departments = useQuery({
    queryKey: ["departments", "employee-options"],

    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,

    queryFn: async ({ signal }) => {
      const options: DepartmentOption[] = [];

      const pageSize = 100;
      const maxPages = 100;

      for (let page = 0; page < maxPages; page++) {
        const { data } = await apiClient.get<
          ApiResponse<{
            content: DepartmentOption[];
            last?: boolean;
            totalPages?: number;
            page?: {
              totalPages: number;
            };
          }>
        >("/departments", {
          signal,
          params: {
            page,
            size: pageSize,
            sort: "id,asc",
          },
        });

        const result = data.data;

        options.push(...result.content);

        const totalPages =
          result.page?.totalPages ?? result.totalPages;

        if (
          result.last === true ||
          result.content.length === 0 ||
          (typeof totalPages === "number" &&
            page + 1 >= totalPages)
        ) {
          return options;
        }
      }

      throw new Error("Department pagination limit exceeded.");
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
      if (!importFile) {
        throw new Error("Choose an Excel file.");
      }

      const form = new FormData();
      form.append("file", importFile);

      const response = await apiClient.post<
        ApiResponse<{
          created: number;
          skipped: number;
          warnings: string[];
        }>
      >("/employees/import", form, {
        timeout: 300_000,
      });

      return response.data.data;
    },

    retry: false,

    onSuccess: async (result) => {
      setImportResult(result);

      setMessage(
        `Imported ${result.created} employees; skipped ${result.skipped}.`
      );

      resetPage();

      await client.invalidateQueries({
        queryKey: employeeKey,
      });
    },

    onError: (error) => {
      console.error("Employee import failed:", error);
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
        <EmployeeEditorDialog
          editor={editor}
          current={current}
          choices={choices}
          departments={departments}
          designations={designations}
          shifts={shifts}
          mainKarigers={mainKarigers}
          designation={designation}
          setDesignation={setDesignation}
          isMainKariger={isMainKariger}
          setIsMainKariger={setIsMainKariger}
          mainDepartment={mainDepartment}
          setMainDepartment={setMainDepartment}
          canViewSalary={canViewSalary}
          today={today}
          save={save}
          submit={submit}
          onClose={() => { if (!save.isPending) setEditor(null); }}
        />
      )}
      <ManageDesignationsDialog
        designationsOpen={designationsOpen}
        setDesignationsOpen={setDesignationsOpen}
        designations={designations}
        addDesignation={addDesignation}
        changeDesignationStatus={changeDesignationStatus}
        newDesignation={newDesignation}
        setNewDesignation={setNewDesignation}
        designationExists={designationExists}
        matchingDesignations={matchingDesignations}
      />
      <ManageShiftsDialog
        shiftsOpen={shiftsOpen}
        setShiftsOpen={setShiftsOpen}
        shifts={shifts}
        saveShift={saveShift}
        changeShiftStatus={changeShiftStatus}
        shiftEditor={shiftEditor}
        setShiftEditor={setShiftEditor}
        shiftCode={shiftCode}
        setShiftCode={setShiftCode}
        shiftName={shiftName}
        setShiftName={setShiftName}
        shiftStart={shiftStart}
        setShiftStart={setShiftStart}
        shiftEnd={shiftEnd}
        setShiftEnd={setShiftEnd}
      />
      <ImportEmployeesDialog
        importOpen={importOpen}
        setImportOpen={setImportOpen}
        importEmployees={importEmployees}
        importResult={importResult}
        importFile={importFile}
        setImportFile={setImportFile}
      />
      <ConfirmDialog open={!!target} title={`${action} Employee`}
        message={`${action} ${target?.fullName ?? ""}?`} confirmLabel={action}
        loading={changeStatus.isPending} onCancel={() => setTarget(null)}
        onConfirm={() => { if (target) changeStatus.mutate(target); }} />
    </>
  );
}
