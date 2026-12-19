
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
import type {
  ApiResponse,
  PageResponse,
} from "../../types/api.types";
import { getErrorMessage } from "../../utils/errorUtils";
import type { User } from "../users/types/user.types";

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

const ASSIGNABLE_ROLES = [
  "SUPERVISOR",
  "PRODUCTION_MANAGER",
] as const;

const MAX_EMPLOYEE_SELECTION = 500;

// Paginated API helper

async function readAll<T>(
  path: string,
  signal: AbortSignal,
  filters: Record<string, unknown> = {},
): Promise<T[]> {
  const results: T[] = [];

  for (let page = 0; ; page += 1) {
    const response = await apiClient.get<
      ApiResponse<PageResponse<T>>
    >(path, {
      signal,
      params: {
        ...filters,
        page,
        size: 100,
        sort: "id,asc",
      },
    });

    const pageData = response.data.data;

    results.push(...pageData.content);

    if (pageData.last) {
      return results;
    }
  }
}

// Assignments Page

export default function AssignmentsPage() {
  const client = useQueryClient();

  // State

  const [user, setUser] = useState<User | null>(null);

  const [selectedDepartments, setSelectedDepartments] =
    useState<Department[]>([]);

  const [employees, setEmployees] =
    useState<Employee[]>([]);

  const [remove, setRemove] =
    useState<Removal | null>(null);

  const [notice, setNotice] = useState("");

  // User scope and API paths

  const supervisor = user?.role === "SUPERVISOR";

  const scope = ["assignments", user?.id];

  const departmentPath =
    `/assignments/users/${user?.id}/departments`;

  const employeePath =
    `/assignments/supervisors/${user?.id}/employees`;

  // Fetch eligible users

  const users = useQuery({
    queryKey: ["users", "assignment-options"],

    queryFn: async ({ signal }) => {
      const groups = await Promise.all(
        ASSIGNABLE_ROLES.map((role) =>
          readAll<User>("/users", signal, {
            active: true,
            role,
          }),
        ),
      );

      return groups.flat();
    },
  });

  // Fetch active departments

  const departmentOptions = useQuery({
    queryKey: ["departments", "assignment-options"],

    queryFn: ({ signal }) =>
      readAll<Department>("/departments", signal, {
        active: true,
      }),
  });

  // Fetch active employees

  const employeeOptions = useQuery({
    queryKey: ["employees", "assignment-options"],

    queryFn: ({ signal }) =>
      readAll<Employee>("/employees", signal, {
        active: true,
      }),

    enabled: supervisor,
  });

  // Fetch assigned departments

  const assignedDepartments = useQuery({
    queryKey: [...scope, "departments"],

    enabled: !!user,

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

    enabled: supervisor,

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
          if (!supervisor) {
            throw new Error(
              "Employees can only be assigned to supervisors.",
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

  const currentEmployees = supervisor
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
    (supervisor
      ? employeeOptions.error ?? assignedEmployees.error
      : null);

  // Event handlers

  const handleUserChange = (value: User | null) => {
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
      <PageHeader title="Assignments" />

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
              label="Supervisor or production manager"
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
                      disabled={mutation.isPending}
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

            <Stack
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
                }
                onClick={() =>
                  mutation.mutate("department")
                }
                sx={{ minHeight: 56 }}
              >
                Assign Departments
              </Button>
            </Stack>
          </Paper>
        )}

        {/* Employee assignments — supervisors only */}

        {supervisor && (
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
                      disabled={mutation.isPending}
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

            <Stack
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
                }
                onClick={() =>
                  mutation.mutate("employees")
                }
                sx={{ minHeight: 56 }}
              >
                Assign Employees
              </Button>
            </Stack>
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
