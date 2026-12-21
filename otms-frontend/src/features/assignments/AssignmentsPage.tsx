
import { useState } from "react";
import {
  Alert,
  Autocomplete,
  Button,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import PageHeader from "../../components/common/PageHeader";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { apiClient } from "../../services/apiClient";
import type { ApiResponse } from "../../types/api.types";
import { getErrorMessage } from "../../utils/errorUtils";
import { useAccess } from "../auth/hooks/useAccess";
import { useAuth } from "../auth/hooks/useAuth";
import { Tabs, Tab } from "@mui/material";
import ReportingHierarchyPanel from "./ReportingHierarchyPanel";

interface EligibleUser {
  id: number;
  username: string;
  fullName: string;
  employeeId: number | null;
  canCreateOt: boolean;
  canApproveProduction: boolean;
}

// Interfaces

interface Department {
  id: number;
  code: string;
  name: string;
}

interface Employee {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentId: number;
}

interface AssignedDepartment {
  departmentId: number;
  departmentName: string;
  departmentCode: string;
}

interface AssignedEmployee {
  employeeId: number;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
}

interface Removal {
  path: string;
  label: string;
}

interface AssignDepartmentRequest {
  userId: number;
  departmentIds: number[];
}

interface AssignEmployeeRequest {
  supervisorId: number;
  employeeIds: number[];
}

type AssignmentOperation =
  | "department"
  | "employees"
  | "remove";

const MAX_EMPLOYEE_SELECTION = 500;

// Assignments Page

function WorkforceAssignments() {
  const client = useQueryClient();
  const access = useAccess();
  const { user: currentUser } = useAuth();
  const canAssign = access.data?.permissions.includes("EMPLOYEE_ASSIGN") ?? false;
  const canRead = canAssign ||
    (access.data?.permissions.includes("ASSIGNMENT_SCOPE_ALL_READ") ?? false);

  // State

  const [user, setUser] = useState<EligibleUser | null>(null);

  const [selectedDepartments, setSelectedDepartments] =
    useState<Department[]>([]);

  const [employees, setEmployees] =
    useState<Employee[]>([]);

  const [remove, setRemove] =
    useState<Removal | null>(null);

  const [notice, setNotice] = useState("");

  // User scope and API paths

  const canCreateOt = user?.canCreateOt ?? false;
  const selfSelected = user?.id === currentUser?.id;

  const scope = ["assignments", user?.id];

  const departmentPath =
    `/assignments/users/${user?.id}/departments`;

  const employeePath =
    `/assignments/supervisors/${user?.id}/employees`;

  // Fetch eligible users

  const users = useQuery({
    queryKey: ["users", "assignment-options"],

    enabled: canRead,
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<EligibleUser[]>>(
      "/assignments/eligible-users", { signal })).data.data,
  });

  // Fetch active departments

  const departmentOptions = useQuery({
    queryKey: ["departments", "assignment-options"],

    enabled: canAssign,
    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<Department[]>>(
      "/assignments/options/departments", { signal })).data.data,
  });

  // Fetch active employees

  const employeeOptions = useQuery({
    queryKey: ["employees", "assignment-options"],

    queryFn: async ({ signal }) => (await apiClient.get<ApiResponse<Employee[]>>(
      "/assignments/options/employees", { signal })).data.data,

    enabled: canAssign && canCreateOt,
  });

  // Fetch assigned departments

  const assignedDepartments = useQuery({
    queryKey: [...scope, "departments"],

    enabled: !!user && canRead,

    queryFn: async ({ signal }) => {
      const response = await apiClient.get<
        ApiResponse<AssignedDepartment[]>
      >(departmentPath, { signal });

      return response.data.data;
    },
  });

  // Fetch assigned employees

  const assignedEmployees = useQuery({
    queryKey: [...scope, "employees"],

    enabled: canRead && canCreateOt,

    queryFn: async ({ signal }) => {
      const response = await apiClient.get<
        ApiResponse<AssignedEmployee[]>
      >(employeePath, { signal });

      return response.data.data;
    },
  });

  // Assignment mutation

  const mutation = useMutation({
    mutationFn: async (
      operation: AssignmentOperation,
    ) => {
      if (!user) {
        throw new Error("Please select a user.");
      }
      if (!canAssign || selfSelected) {
        throw new Error("You cannot assign access to this user.");
      }

      switch (operation) {
        case "department": {
          if (!selectedDepartments.length) {
            throw new Error(
              "Please select at least one department.",
            );
          }

          const request: AssignDepartmentRequest = {
            userId: user.id,
            departmentIds: selectedDepartments.map(
              ({ id }) => id,
            ),
          };

          await apiClient.post(
            "/assignments/departments",
            request,
          );

          break;
        }

        case "employees": {
          if (!canCreateOt) {
            throw new Error(
              "The selected user needs the OT request creation permission.",
            );
          }

          if (!employees.length) {
            throw new Error(
              "Please select at least one employee.",
            );
          }

          const request: AssignEmployeeRequest = {
            supervisorId: user.id,
            employeeIds: employees.map(({ id }) => id),
          };

          await apiClient.post(
            "/assignments/employees",
            request,
          );

          break;
        }

        case "remove": {
          if (!remove) {
            throw new Error(
              "No assignment selected for removal.",
            );
          }

          await apiClient.delete(remove.path);

          break;
        }
      }
    },

    onMutate: () => {
      setNotice("");
    },

    onSuccess: async (_, operation) => {
      switch (operation) {
        case "department":
          setNotice(
            "Departments assigned successfully.",
          );
          break;

        case "employees":
          setNotice(
            "Employees assigned successfully.",
          );
          break;

        case "remove":
          setNotice(
            "Assignment removed successfully.",
          );
          break;
      }

      setSelectedDepartments([]);
      setEmployees([]);

      await client.invalidateQueries({
        queryKey: scope,
      });
    },

    onSettled: () => {
      setRemove(null);
    },
  });

  // Derived data

  const departments = assignedDepartments.data ?? [];

  const currentEmployees = canCreateOt
    ? assignedEmployees.data ?? []
    : [];

  const assignedDepartmentIds = new Set(
    departments.map(({ departmentId }) => departmentId),
  );

  const assignedEmployeeIds = new Set(
    currentEmployees.map(({ employeeId }) => employeeId),
  );

  // Exclude already assigned departments

  const availableDepartments = (
    departmentOptions.data ?? []
  ).filter(
    (department) =>
      !assignedDepartmentIds.has(department.id),
  );

  // Employees belonging to assigned departments
  // and not already assigned to this supervisor

  const eligibleEmployees = (
    employeeOptions.data ?? []
  ).filter(
    (employee) =>
      assignedDepartmentIds.has(employee.departmentId) &&
      !assignedEmployeeIds.has(employee.id) &&
      employee.id !== user?.employeeId,
  );

  // Error handling

  const error =
    mutation.error ??
    users.error ??
    departmentOptions.error ??
    assignedDepartments.error ??
    (canCreateOt
      ? employeeOptions.error ?? assignedEmployees.error
      : null);

  // Event handlers

  const handleUserChange = (value: EligibleUser | null) => {
    setUser(value);
    setSelectedDepartments([]);
    setEmployees([]);
    setRemove(null);
    setNotice("");
    mutation.reset();
  };

  // Render

  return (
    <>

      <Stack spacing={2}>
        {/* Error notification */}

        {error && (
          <Alert severity="error">
            {getErrorMessage(error)}
          </Alert>
        )}

        {/* Success notification */}

        {notice && (
          <Alert
            severity="success"
            onClose={() => setNotice("")}
          >
            {notice}
          </Alert>
        )}

        {/* User selection */}

        <Autocomplete
          options={users.data ?? []}
          value={user}
          loading={users.isFetching}
          disabled={mutation.isPending}
          getOptionDisabled={(option) => option.id === currentUser?.id}
          isOptionEqualToValue={(option, value) =>
            option.id === value.id
          }
          getOptionLabel={(option) =>
            `${option.fullName} (${option.username})`
          }
          onChange={(_, value) =>
            handleUserChange(value)
          }
          renderInput={(params) => (
            <TextField
              {...params}
              label="User eligible for workforce assignments"
            />
          )}
        />

        {/* Department assignments */}

        {user && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6">
              Assigned Departments
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
            >
              Total assigned: {departments.length}
            </Typography>

            <List dense>
              {departments.map((item) => (
                <ListItem
                  key={item.departmentId}
                  secondaryAction={
                    <Button
                      color="error"
                      disabled={mutation.isPending || !canAssign || selfSelected}
                      onClick={() =>
                        setRemove({
                          path:
                            `${departmentPath}/${item.departmentId}`,
                          label: item.departmentName,
                        })
                      }
                    >
                      Remove
                    </Button>
                  }
                >
                  <ListItemText
                    primary={
                      `${item.departmentName} (${item.departmentCode})`
                    }
                  />
                </ListItem>
              ))}

              {assignedDepartments.isSuccess &&
                !departments.length && (
                  <ListItem>
                    <ListItemText
                      primary="No departments assigned"
                    />
                  </ListItem>
                )}
            </List>

            {canAssign && <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ alignItems: { xs: "stretch", sm: "flex-start" } }}
            >
              {/* Multiple department selection */}

              <Autocomplete
                multiple
                disableCloseOnSelect
                filterSelectedOptions
                options={availableDepartments}
                value={selectedDepartments}
                loading={departmentOptions.isFetching}
                disabled={
                  mutation.isPending ||
                  !canAssign || selfSelected ||
                  !assignedDepartments.isSuccess
                }
                sx={{ flex: 1 }}
                isOptionEqualToValue={(option, value) =>
                  option.id === value.id
                }
                getOptionLabel={(option) =>
                  `${option.name} (${option.code})`
                }
                onChange={(_, value) =>
                  setSelectedDepartments(value)
                }
                noOptionsText="No available departments"
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Departments to assign"
                    placeholder="Select departments"
                    helperText={
                      `${selectedDepartments.length} department(s) selected`
                    }
                  />
                )}
              />

              <Button
                variant="contained"
                disabled={
                  !selectedDepartments.length ||
                  !assignedDepartments.isSuccess ||
                  mutation.isPending
                  || !canAssign || selfSelected
                }
                onClick={() =>
                  mutation.mutate("department")
                }
                sx={{ minHeight: 56 }}
              >
                Assign Departments
              </Button>
            </Stack>}
          </Paper>
        )}

        {/* Employee assignments for OT request creators */}

        {canCreateOt && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6">
              Assigned Employees
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
            >
              Total assigned: {currentEmployees.length}
            </Typography>

            <List dense>
              {currentEmployees.map((item) => (
                <ListItem
                  key={item.employeeId}
                  secondaryAction={
                    <Button
                      color="error"
                      disabled={mutation.isPending || !canAssign || selfSelected}
                      onClick={() =>
                        setRemove({
                          path:
                            `${employeePath}/${item.employeeId}`,
                          label: item.employeeName,
                        })
                      }
                    >
                      Remove
                    </Button>
                  }
                >
                  <ListItemText
                    primary={
                      `${item.employeeName} (${item.employeeCode})`
                    }
                    secondary={item.departmentName}
                  />
                </ListItem>
              ))}

              {assignedEmployees.isSuccess &&
                !currentEmployees.length && (
                  <ListItem>
                    <ListItemText
                      primary="No employees assigned"
                    />
                  </ListItem>
                )}
            </List>

            {assignedDepartments.isSuccess &&
              !departments.length && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Assign at least one department before
                  assigning employees.
                </Alert>
              )}

            {canAssign && <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ alignItems: { xs: "stretch", sm: "flex-start" } }}
            >
              <Autocomplete
                multiple
                disableCloseOnSelect
                filterSelectedOptions
                options={eligibleEmployees}
                value={employees}
                loading={employeeOptions.isFetching}
                disabled={
                  mutation.isPending ||
                  !canAssign || selfSelected ||
                  !assignedDepartments.isSuccess ||
                  !assignedEmployees.isSuccess ||
                  !departments.length
                }
                sx={{ flex: 1 }}
                isOptionEqualToValue={(option, value) =>
                  option.id === value.id
                }
                getOptionLabel={(option) =>
                  `${option.fullName} (${option.employeeCode})`
                }
                getOptionDisabled={() =>
                  employees.length >= MAX_EMPLOYEE_SELECTION
                }
                onChange={(_, value) => {
                  if (
                    value.length <= MAX_EMPLOYEE_SELECTION
                  ) {
                    setEmployees(value);
                  }
                }}
                noOptionsText="No eligible employees"
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Employees to assign"
                    placeholder="Select employees"
                    helperText={
                      `${employees.length}/${MAX_EMPLOYEE_SELECTION} employees selected`
                    }
                  />
                )}
              />

              <Button
                variant="contained"
                disabled={
                  !employees.length ||
                  !assignedDepartments.isSuccess ||
                  !assignedEmployees.isSuccess ||
                  mutation.isPending
                  || !canAssign || selfSelected
                }
                onClick={() =>
                  mutation.mutate("employees")
                }
                sx={{ minHeight: 56 }}
              >
                Assign Employees
              </Button>
            </Stack>}
          </Paper>
        )}
      </Stack>

      {/* Remove assignment confirmation */}

      <ConfirmDialog
        open={!!remove}
        title="Remove Assignment"
        message={
          `Remove the assignment for ${remove?.label ?? ""}?`
        }
        confirmLabel="Remove"
        loading={mutation.isPending}
        onCancel={() => setRemove(null)}
        onConfirm={() => mutation.mutate("remove")}
      />
    </>
  );
}
export default function AssignmentsPage() {
  const [tab, setTab] = useState(0);

  return (
    <Stack spacing={3}>
      <PageHeader title="Assignments" />

      <Tabs
        value={tab}
        onChange={(_, value) => setTab(value)}
        variant="scrollable"
      >
        <Tab label="Workforce Assignments" />
        <Tab label="Reporting Hierarchy" />
      </Tabs>

      {tab === 0 && <WorkforceAssignments />}

      {tab === 1 && <ReportingHierarchyPanel />}
    </Stack>
  );
}
