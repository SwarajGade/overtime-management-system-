import { useState, type FormEvent } from "react";

import {
  Alert,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
} from "@mui/material";

import {
  DataGrid,
  type GridColDef,
} from "@mui/x-data-grid";

import {
  useMutation,
  useQuery,
} from "@tanstack/react-query";

import PageHeader from "../../components/common/PageHeader";

import { apiClient } from "../../services/apiClient";
import { getErrorMessage } from "../../utils/errorUtils";

import {
  getTodayDate,
  getCurrentMonth,
} from "../../utils/dateUtils";

import { useAuth } from "../auth/hooks/useAuth";
import { readApi, statuses } from "../overtime/overtimeApi";

// TYPES

type ReportRow = Record<string, string | number | null>;

type Report =
  | "daily"
  | "monthly"
  | "employees"
  | "departments"
  | "approval-status";

interface Filters {
  report: Report;
  date: string;
  month: string;
  fromDate: string;
  toDate: string;
  departmentId: string;
  employeeId: string;
}

interface DepartmentOption {
  id: number;
  code: string;
  name: string;
}

interface EmployeeOption {
  id: number;
  employeeCode: string;
  employeeName: string;
  departmentId: number;
}

// REPORT LABELS

const labels: Record<Report, string> = {
  daily: "Daily overtime",
  monthly: "Monthly overtime",
  employees: "Employee overtime",
  departments: "Department summary",
  "approval-status": "Approval status",
};

// REPORT COLUMNS

const employeeColumns = [
  ["employeeCode", "Employee Code"],
  ["employeeName", "Employee"],
  ["departmentName", "Department"],
];

const dailyColumns = [
  ["requestId", "Request ID"],
  ["workDate", "Work Date"],
  ...employeeColumns,
  ["overtimeMinutes", "OT Hours"],
];

const reportColumns: Record<Report, string[][]> = {
  daily: dailyColumns,

  monthly: [
    ["month", "Month"],
    ...employeeColumns,
    ["overtimeDays", "Days"],
    ["overtimeEntries", "Entries"],
    ["totalOvertimeMinutes", "OT Hours"],
  ],

  employees: dailyColumns,

  departments: [
    ["departmentName", "Department"],
    ["approvedRequests", "Approved Requests"],
    ["employeeCount", "Employees"],
    ["overtimeEntries", "Entries"],
    ["totalOvertimeMinutes", "OT Hours"],
  ],

  "approval-status": [
    ["status", "Status"],
    ["requestCount", "Requests"],
  ],
};

// REPORTS PAGE

export default function ReportsPage() {
  const { user } = useAuth();

  const canExport =
    user?.role === "ADMIN" ||
    user?.role === "MANAGEMENT";

  // STATE

  const [report, setReport] =
    useState<Report>("daily");

  const [filters, setFilters] =
    useState<Filters | null>(null);

  const [validation, setValidation] =
    useState("");

  const [departmentId, setDepartmentId] =
    useState("");

  const [employeeId, setEmployeeId] =
    useState("");

  const range =
    report !== "daily" &&
    report !== "monthly";

  const showEmployeeFilter =
    report === "daily" ||
    report === "monthly" ||
    report === "employees";

  // DEPARTMENT OPTIONS

  const departments = useQuery({
    queryKey: [
      "departments",
      "report-options",
      user?.id,
    ],

    enabled: !!user,

    queryFn: ({ signal }) =>
      readApi<DepartmentOption[]>(
        "/reports/department-options",
        signal
      ),
  });

  // EMPLOYEE OPTIONS BY DEPARTMENT

  const employees = useQuery({
    queryKey: [
      "employees",
      "report-options",
      user?.id,
      departmentId,
    ],

    enabled:
      !!user &&
      !!departmentId &&
      showEmployeeFilter,

    queryFn: ({ signal }) =>
      readApi<EmployeeOption[]>(
        "/reports/employee-options",
        signal,
        {
          departmentId: Number(departmentId),
        }
      ),
  });

  // REPORT QUERY

  const result = useQuery({
    queryKey: ["reports", user?.id, filters],

    enabled: !!user && !!filters,

    queryFn: ({ signal }) => {
      if (!filters) return [];

      const {
        report,
        departmentId,
        employeeId,
        fromDate,
        toDate,
        date,
        month,
      } = filters;

      const path =
        report === "employees"
          ? `employees/${employeeId}`
          : report;

      return readApi<ReportRow[]>(
        `/reports/${path}`,
        signal,
        {
          departmentId:
            departmentId || undefined,

          employeeId:
            report === "daily" ||
              report === "monthly"
              ? employeeId || undefined
              : undefined,

          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          date: date || undefined,
          month: month || undefined,
        }
      );
    },
  });

  // EXCEL EXPORT

  const download = useMutation({
    mutationFn: async (parameters: Filters) => {
      const response = await apiClient.get<Blob>(
        "/reports/export/monthly",
        {
          responseType: "blob",

          params: {
            month:
              parameters.month || undefined,

            departmentId:
              parameters.departmentId || undefined,
          },
        }
      );

      const url = URL.createObjectURL(response.data);

      const link = document.createElement("a");

      link.href = url;

      link.download =
        /filename="?([^";]+)"?/i.exec(
          String(
            response.headers["content-disposition"] ?? ""
          )
        )?.[1] ??
        `OT_Report${parameters.month
          ? `_${parameters.month}`
          : ""
        }.xlsx`;

      link.click();

      setTimeout(
        () => URL.revokeObjectURL(url),
        1000
      );
    },
  });

  // FORM SUBMISSION

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const values = new FormData(event.currentTarget);

    const get = (key: string) =>
      String(values.get(key) ?? "");

    const next: Filters = {
      report,

      date: get("date"),

      month: get("month"),

      fromDate: get("fromDate"),

      toDate: get("toDate"),

      departmentId:
        report === "employees"
          ? ""
          : departmentId,

      employeeId:
        showEmployeeFilter
          ? employeeId
          : "",
    };

    // DEPARTMENT VALIDATION

    if (report === "employees" && !departmentId) {
      setValidation("Please select a department.");
      return;
    }

    // EMPLOYEE LOADING VALIDATION

    if (showEmployeeFilter && employees.isFetching) {
      setValidation(
        "Please wait while employees are loading."
      );
      return;
    }

    if (
      showEmployeeFilter &&
      departmentId &&
      employees.isError
    ) {
      setValidation("Unable to load employees.");
      return;
    }

    // EMPLOYEE VALIDATION

    if (report === "employees" && !employeeId) {
      setValidation("Please select an employee.");
      return;
    }

    if (
      showEmployeeFilter &&
      employeeId &&
      !employees.data?.some(
        (item) => String(item.id) === employeeId
      )
    ) {
      setValidation("Please select a valid employee.");
      return;
    }

    // DATE VALIDATION

    if (
      next.fromDate &&
      next.toDate &&
      next.fromDate > next.toDate
    ) {
      setValidation(
        "The end date must follow the start date."
      );
      return;
    }

    setValidation("");

    const isExport =
      (event.nativeEvent as SubmitEvent)
        .submitter
        ?.getAttribute("value") === "export";

    if (
      canExport &&
      report === "monthly" &&
      isExport
    ) {
      if (employeeId) {
        setValidation(
          "Select All employees to export the monthly report."
        );
        return;
      }

      download.mutate(next);
    } else if (
      JSON.stringify(filters) === JSON.stringify(next)
    ) {
      void result.refetch();
    } else {
      setFilters(next);
    }
  }

  // DATAGRID COLUMNS

  const columns: GridColDef[] =
    reportColumns[filters?.report ?? report].map(
      ([field, headerName]) => ({
        field,
        headerName,
        flex: 1,
        minWidth: 115,

        valueFormatter: (
          value: string | number | undefined
        ) => {
          if (
            typeof value === "number" &&
            /minutes$/i.test(field)
          ) {
            return (value / 60).toFixed(2);
          }

          return field === "status"
            ? statuses[value as keyof typeof statuses] ?? value
            : value;
        },
      })
    );

  // PAGE UI

  return (
    <Stack spacing={2}>
      <PageHeader title="Reports" />

      {/* ERROR MESSAGES */}

      {validation && (
        <Alert severity="error">
          {validation}
        </Alert>
      )}

      {result.isError && (
        <Alert severity="error">
          {getErrorMessage(result.error)}
        </Alert>
      )}

      {departments.isError && (
        <Alert severity="error">
          {getErrorMessage(departments.error)}
        </Alert>
      )}

      {showEmployeeFilter &&
        departmentId &&
        employees.isError && (
          <Alert severity="error">
            {getErrorMessage(employees.error)}
          </Alert>
        )}

      {download.isError && (
        <Alert severity="error">
          {getErrorMessage(download.error)}
        </Alert>
      )}

      {/* REPORT FILTERS */}

      <Paper
        component="form"
        onSubmit={submit}
        variant="outlined"
        sx={{ p: 2 }}
      >
        <Stack
          direction={{
            xs: "column",
            md: "row",
          }}
          spacing={2}
          useFlexGap
          sx={{ flexWrap: "wrap" }}
        >
          {/* REPORT TYPE */}

          <TextField
            select
            label="Report"
            value={report}
            sx={{ minWidth: 180 }}
            onChange={(event) => {
              setReport(event.target.value as Report);

              setDepartmentId("");
              setEmployeeId("");

              setFilters(null);
              setValidation("");

              download.reset();
            }}
          >
            {Object.entries(labels).map(
              ([value, label]) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              )
            )}
          </TextField>

          {/* DAILY / MONTHLY DATE */}

          {!range && (
            <TextField
              key={report}
              type={
                report === "daily"
                  ? "date"
                  : "month"
              }
              name={
                report === "daily"
                  ? "date"
                  : "month"
              }
              label={
                report === "daily"
                  ? "Date"
                  : "Month"
              }
              defaultValue={
                report === "daily"
                  ? getTodayDate()
                  : getCurrentMonth()
              }
              slotProps={{
                inputLabel: { shrink: true },
              }}
            />
          )}

          {/* FROM DATE */}

          {range && (
            <TextField
              key={`${report}-fromDate`}
              type="date"
              name="fromDate"
              label="From"
              defaultValue={getTodayDate()}
              slotProps={{
                inputLabel: { shrink: true },
              }}
            />
          )}

          {/* TO DATE */}

          {range && (
            <TextField
              key={`${report}-toDate`}
              type="date"
              name="toDate"
              label="To"
              defaultValue={getTodayDate()}
              slotProps={{
                inputLabel: { shrink: true },
              }}
            />
          )}

          {/* DEPARTMENT DROPDOWN */}

          <TextField
            select
            name="departmentId"
            label="Department"
            value={departmentId}
            required={report === "employees"}
            disabled={
              departments.isPending ||
              departments.isError
            }
            sx={{ minWidth: 180 }}
            onChange={(event) => {
              setDepartmentId(event.target.value);

              // Reset employee when department changes
              setEmployeeId("");
              setValidation("");
            }}
          >
            <MenuItem value="">
              {report === "employees"
                ? "Select department"
                : "All departments"}
            </MenuItem>

            {(departments.data ?? []).map((item) => (
              <MenuItem
                key={item.id}
                value={String(item.id)}
              >
                {item.name} ({item.code})
              </MenuItem>
            ))}
          </TextField>

          {/* EMPLOYEE DROPDOWN */}

          {showEmployeeFilter && (
            <TextField
              select
              name="employeeId"
              label="Employee"
              value={employeeId}
              required={report === "employees"}
              disabled={
                !departmentId ||
                employees.isFetching ||
                employees.isError
              }
              sx={{ minWidth: 220 }}
              slotProps={{
                select: {
                  displayEmpty: true,
                },
              inputLabel: {
                shrink: true,
              },
            }}
              onChange={(event) => {
                setEmployeeId(event.target.value);
                setValidation("");
              }}
              helperText={
                !departmentId
                  ? "Select a department first"
                  : employees.isFetching
                    ? "Loading employees..."
                    : employees.isError
                      ? "Unable to load employees"
                      : employees.data?.length === 0
                        ? "No employees found"
                        : undefined
              }
            >
              <MenuItem value="">
                {report === "employees"
                  ? "Select employee"
                  : "All employees"}
              </MenuItem>

              {(employees.data ?? []).map((item) => (
                <MenuItem
                  key={item.id}
                  value={String(item.id)}
                >
                  {item.employeeName} ({item.employeeCode})
                </MenuItem>
              ))}
            </TextField>
          )}

          {/* RUN REPORT */}

          <Button
            type="submit"
            variant="contained"
            disabled={
              departments.isPending ||
              departments.isError ||
              (showEmployeeFilter &&
                !!departmentId &&
                (employees.isFetching || employees.isError)) ||
              (report === "employees" && !employeeId)
            }
          >
            Run Report
          </Button>

          {/* EXPORT EXCEL */}

          {report === "monthly" && canExport && (
            <Button
              type="submit"
              value="export"
              variant="outlined"
              disabled={
                download.isPending ||
                departments.isPending ||
                departments.isError ||
                (!!departmentId &&
                  (employees.isFetching || employees.isError)) ||
                !!employeeId
              }
            >
              {download.isPending
                ? "Exporting..."
                : "Export Excel"}
            </Button>
          )}
        </Stack>

        {report === "monthly" &&
          canExport &&
          employeeId && (
            <Alert severity="info" sx={{ mt: 2 }}>
              Select All employees to export the monthly
              report.
            </Alert>
          )}
      </Paper>

      {/* REPORT RESULTS */}

      {filters && (
        <DataGrid
          rows={(result.data ?? []).map(
            (row, index) => ({
              ...row,
              id: index + 1,
            })
          )}
          columns={columns}
          loading={result.isFetching}
          pageSizeOptions={[10, 25, 50, 100]}
          initialState={{
            pagination: {
              paginationModel: {
                pageSize: 25,
              },
            },
          }}
          disableRowSelectionOnClick
          sx={{ height: 590 }}
        />
      )}
    </Stack>
  );
}
