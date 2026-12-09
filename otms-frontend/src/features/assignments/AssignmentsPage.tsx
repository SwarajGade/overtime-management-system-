import { useState } from "react";
import { Alert, Autocomplete, Button, List, ListItem, ListItemText, Paper, Stack, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import PageHeader from "../../components/common/PageHeader";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { apiClient } from "../../services/apiClient";
import type { ApiResponse, PageResponse } from "../../types/api.types";
import { getErrorMessage } from "../../utils/errorUtils";
import type { User } from "../users/types/user.types";

interface Department { id: number; code: string; name: string }
interface Employee { id: number; employeeCode: string; fullName: string; departmentId: number }
interface AssignedDepartment { departmentId: number; departmentName: string; departmentCode: string }
interface AssignedEmployee { employeeId: number; employeeName: string; employeeCode: string; departmentName: string }
interface Removal { path: string; label: string }

async function readAll<T>(path: string, signal: AbortSignal, filters: Record<string, unknown> = {}) {
  const results: T[] = [];
  for (let page = 0; ; page += 1) {
    const response = await apiClient.get<ApiResponse<PageResponse<T>>>(path, {
      signal, params: { ...filters, page, size: 100, sort: "id,asc" },
    });
    results.push(...response.data.data.content);
    if (response.data.data.last) return results;
  }
}

export default function AssignmentsPage() {
  const client = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [department, setDepartment] = useState<Department | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [remove, setRemove] = useState<Removal | null>(null);
  const [notice, setNotice] = useState("");
  const supervisor = user?.role === "SUPERVISOR";
  const scope = ["assignments", user?.id];
  const departmentPath = `/assignments/users/${user?.id}/departments`;
  const employeePath = `/assignments/supervisors/${user?.id}/employees`;

  const users = useQuery({
    queryKey: ["users", "assignment-options"],
    queryFn: async ({ signal }) => {
      const groups = await Promise.all(["SUPERVISOR", "PRODUCTION_MANAGER"].map((role) =>
        readAll<User>("/users", signal, { active: true, role })));
      return groups.flat();
    },
  });
  const departmentOptions = useQuery({
    queryKey: ["departments", "assignment-options"],
    queryFn: ({ signal }) => readAll<Department>("/departments", signal, { active: true }),
  });
  const employeeOptions = useQuery({
    queryKey: ["employees", "assignment-options"],
    queryFn: ({ signal }) => readAll<Employee>("/employees", signal, { active: true }),
    enabled: supervisor,
  });
  const assignedDepartments = useQuery({
    queryKey: [...scope, "departments"], enabled: !!user,
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<AssignedDepartment[]>>(departmentPath, { signal })).data.data,
  });
  const assignedEmployees = useQuery({
    queryKey: [...scope, "employees"], enabled: supervisor,
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<AssignedEmployee[]>>(employeePath, { signal })).data.data,
  });

  const mutation = useMutation({
    mutationFn: async (operation: "department" | "employees" | "remove") => {
      if (operation === "department" && user && department) {
        await apiClient.post("/assignments/departments", { userId: user.id, departmentId: department.id });
      } else if (operation === "employees" && user && employees.length) {
        await apiClient.post("/assignments/employees", { supervisorId: user.id, employeeIds: employees.map(({ id }) => id) });
      } else if (operation === "remove" && remove) {
        await apiClient.delete(remove.path);
      }
    },
    onSuccess: async (_, operation) => {
      setNotice(operation === "remove" ? "Assignment removed." : "Assignment saved.");
      setDepartment(null);
      setEmployees([]);
      await client.invalidateQueries({ queryKey: scope });
    },
    onSettled: () => setRemove(null),
  });
  const departments = assignedDepartments.data ?? [];
  const currentEmployees = assignedEmployees.data ?? [];
  const eligibleEmployees = (employeeOptions.data ?? []).filter((employee) =>
    departments.some(({ departmentId }) => departmentId === employee.departmentId) &&
    !currentEmployees.some(({ employeeId }) => employeeId === employee.id));
  const error = mutation.error ?? users.error ?? departmentOptions.error ?? employeeOptions.error ??
    assignedDepartments.error ?? assignedEmployees.error;

  return (
    <>
      <PageHeader title="Assignments" />
      <Stack spacing={2}>
        {error && <Alert severity="error">{getErrorMessage(error)}</Alert>}
        {notice && <Alert severity="success" onClose={() => setNotice("")}>{notice}</Alert>}
        <Autocomplete options={users.data ?? []} value={user} loading={users.isFetching}
          disabled={mutation.isPending} isOptionEqualToValue={(option, value) => option.id === value.id}
          getOptionLabel={(option) => `${option.fullName} (${option.username})`}
          onChange={(_, value) => {
            setUser(value);
            setDepartment(null);
            setEmployees([]);
            setNotice("");
            mutation.reset();
          }}
          renderInput={(params) => <TextField {...params} label="Supervisor or production manager" />} />
        {user && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6">Assigned Departments</Typography>
            <List dense>
              {departments.map((item) => (
                <ListItem key={item.departmentId} secondaryAction={
                  <Button disabled={mutation.isPending} onClick={() => setRemove({
                    path: `${departmentPath}/${item.departmentId}`, label: item.departmentName,
                  })}>Remove</Button>
                }><ListItemText primary={`${item.departmentName} (${item.departmentCode})`} /></ListItem>
              ))}
              {assignedDepartments.isSuccess && !departments.length && <ListItem><ListItemText primary="No departments assigned" /></ListItem>}
            </List>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <Autocomplete options={(departmentOptions.data ?? []).filter((option) =>
                !departments.some(({ departmentId }) => departmentId === option.id))}
                sx={{ flex: 1 }} value={department} loading={departmentOptions.isFetching}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                getOptionLabel={(option) => `${option.name} (${option.code})`}
                onChange={(_, value) => setDepartment(value)}
                renderInput={(params) => <TextField {...params} label="Department to assign" />} />
              <Button variant="contained" disabled={!department || !assignedDepartments.isSuccess || mutation.isPending}
                onClick={() => mutation.mutate("department")}>Assign Department</Button>
            </Stack>
          </Paper>
        )}
        {supervisor && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6">Assigned Employees</Typography>
            <List dense>
              {currentEmployees.map((item) => (
                <ListItem key={item.employeeId} secondaryAction={
                  <Button disabled={mutation.isPending} onClick={() => setRemove({
                    path: `${employeePath}/${item.employeeId}`, label: item.employeeName,
                  })}>Remove</Button>
                }><ListItemText primary={`${item.employeeName} (${item.employeeCode})`} secondary={item.departmentName} /></ListItem>
              ))}
              {assignedEmployees.isSuccess && !currentEmployees.length && <ListItem><ListItemText primary="No employees assigned" /></ListItem>}
            </List>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <Autocomplete multiple options={eligibleEmployees} value={employees} loading={employeeOptions.isFetching}
                sx={{ flex: 1 }} isOptionEqualToValue={(option, value) => option.id === value.id}
                getOptionLabel={(option) => `${option.fullName} (${option.employeeCode})`}
                getOptionDisabled={() => employees.length >= 500}
                onChange={(_, value) => setEmployees(value)}
                renderInput={(params) => <TextField {...params} label="Employees to assign" />} />
              <Button variant="contained" disabled={!employees.length || !assignedEmployees.isSuccess || mutation.isPending}
                onClick={() => mutation.mutate("employees")}>Assign Employees</Button>
            </Stack>
          </Paper>
        )}
      </Stack>
      <ConfirmDialog open={!!remove} title="Remove Assignment"
        message={`Remove the assignment for ${remove?.label ?? ""}?`} confirmLabel="Remove"
        loading={mutation.isPending} onCancel={() => setRemove(null)} onConfirm={() => mutation.mutate("remove")} />
    </>
  );
}
