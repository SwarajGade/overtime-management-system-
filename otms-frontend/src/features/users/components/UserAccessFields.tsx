import { useQuery } from "@tanstack/react-query";
import {
  Alert, Autocomplete, Checkbox, FormControlLabel, FormGroup,
  Stack, TextField, Typography,
} from "@mui/material";
import { apiClient } from "../../../services/apiClient";
import type { ApiResponse, PageResponse } from "../../../types/api.types";
import { PERMISSION_GROUPS, permissionLabel, type PermissionCode } from "../types/permissions";
import type { UserAccess } from "../types/user.types";

interface EmployeeOption {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentId: number;
}

interface DepartmentOption {
  id: number;
  code: string;
  name: string;
}

type Props = {
  value: UserAccess;
  onChange: (value: UserAccess) => void;
  employeeError?: string;
};

async function loadAll<T>(path: string): Promise<T[]> {
  const result: T[] = [];
  for (let page = 0; ; page += 1) {
    const response = await apiClient.get<ApiResponse<PageResponse<T>>>(path, {
      params: { page, size: 200, active: true, sort: "id,asc" },
    });
    result.push(...response.data.data.content);
    if (response.data.data.last) return result;
  }
}

export default function UserAccessFields({ value, onChange, employeeError }: Props) {
  const departments = useQuery({
    queryKey: ["user-access-departments"],
    queryFn: () => loadAll<DepartmentOption>("/departments"),
  });
  const employees = useQuery({
    queryKey: ["user-access-employees"],
    queryFn: () => loadAll<EmployeeOption>("/employees"),
  });

  const departmentOptions = departments.data ?? [];
  const employeeOptions = employees.data ?? [];
  const scopedEmployees = employeeOptions.filter((employee) =>
    value.departmentIds.includes(employee.departmentId));

  return (
    <Stack spacing={2}>
      {(departments.isError || employees.isError) && (
        <Alert severity="error">Could not load employee or department choices.</Alert>
      )}
      <Autocomplete
        options={employeeOptions}
        value={employeeOptions.find((employee) => employee.id === value.employeeId) ?? null}
        getOptionLabel={(employee) => `${employee.employeeCode} · ${employee.fullName}`}
        isOptionEqualToValue={(a, b) => a.id === b.id}
        onChange={(_, employee) => onChange({ ...value, employeeId: employee?.id ?? 0 })}
        renderInput={(params) => (
          <TextField {...params} label="Linked employee" required
            error={!!employeeError} helperText={employeeError ?? "Each user must link to one employee."} />
        )}
      />
      <Autocomplete
        multiple
        options={departmentOptions}
        value={departmentOptions.filter((department) => value.departmentIds.includes(department.id))}
        getOptionLabel={(department) => `${department.code} · ${department.name}`}
        isOptionEqualToValue={(a, b) => a.id === b.id}
        onChange={(_, selected) => {
          const departmentIds = selected.map((department) => department.id);
          onChange({ ...value, departmentIds,
            employeeIds: value.employeeIds.filter((id) =>
              employeeOptions.some((employee) => employee.id === id && departmentIds.includes(employee.departmentId))) });
        }}
        renderInput={(params) => <TextField {...params} label="Allowed departments" />}
      />
      <Autocomplete
        multiple
        options={scopedEmployees}
        value={scopedEmployees.filter((employee) => value.employeeIds.includes(employee.id))}
        getOptionLabel={(employee) => `${employee.employeeCode} · ${employee.fullName}`}
        isOptionEqualToValue={(a, b) => a.id === b.id}
        onChange={(_, selected) => onChange({ ...value, employeeIds: selected.map((employee) => employee.id) })}
        renderInput={(params) => <TextField {...params} label="Allowed employees" />}
      />
      <Typography variant="subtitle1">Application actions</Typography>
      {Object.entries(PERMISSION_GROUPS).map(([group, codes]) => (
        <Stack key={group} spacing={0.5}>
          <Typography variant="subtitle2">{group}</Typography>
          <FormGroup>
            {codes.map((code: PermissionCode) => (
              <FormControlLabel key={code}
                control={<Checkbox checked={value.permissions.includes(code)}
                  onChange={(_, checked) => onChange({ ...value, permissions: checked
                    ? [...value.permissions, code]
                    : value.permissions.filter((current) => current !== code) })} />}
                label={permissionLabel(code)} />
            ))}
          </FormGroup>
        </Stack>
      ))}
    </Stack>
  );
}
