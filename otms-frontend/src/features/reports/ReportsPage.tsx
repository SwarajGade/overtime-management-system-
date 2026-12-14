import { useState, type FormEvent } from "react";
import { Alert, Button, MenuItem, Paper, Stack, TextField } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { useMutation, useQuery } from "@tanstack/react-query";
import PageHeader from "../../components/common/PageHeader";
import { apiClient } from "../../services/apiClient";
import { getErrorMessage } from "../../utils/errorUtils";
import { getTodayDate,getCurrentMonth } from "../../utils/dateUtils";

import { useAuth } from "../auth/hooks/useAuth";
import { readApi, statuses } from "../overtime/overtimeApi";

type ReportRow = Record<string, string | number | null>;
type Report = "daily" | "monthly" | "employees" | "departments" | "approval-status";
interface Filters {
  report: Report;
  date: string;
  month: string;
  fromDate: string;
  toDate: string;
  departmentId: string;
  employeeId: string;
}
interface DepartmentOption { id: number; code: string; name: string }
const labels: Record<Report, string> = {
  daily: "Daily overtime", monthly: "Monthly overtime", employees: "Employee overtime",
  departments: "Department summary", "approval-status": "Approval status",
};
const employeeColumns = [
  ["employeeCode", "Employee Code"], ["employeeName", "Employee"], ["departmentName", "Department"],
];
const dailyColumns = [["requestId", "Request ID"], ["workDate", "Work Date"], ...employeeColumns, ["overtimeMinutes", "OT Hours"]];
const reportColumns: Record<Report, string[][]> = {
  daily: dailyColumns,
  monthly: [["month", "Month"], ...employeeColumns, ["overtimeDays", "Days"], ["overtimeEntries", "Entries"], ["totalOvertimeMinutes", "OT Hours"]],
  employees: dailyColumns,
  departments: [["departmentName", "Department"], ["approvedRequests", "Approved Requests"],
    ["employeeCount", "Employees"], ["overtimeEntries", "Entries"], ["totalOvertimeMinutes", "OT Hours"]],
  "approval-status": [["status", "Status"], ["requestCount", "Requests"]],
};

export default function ReportsPage() {
  const { user } = useAuth();
  const canExport = user?.role === "ADMIN" || user?.role === "MANAGEMENT";
  const [report, setReport] = useState<Report>("daily");
  const [filters, setFilters] = useState<Filters | null>(null);
  const [validation, setValidation] = useState("");
  const range = report !== "daily" && report !== "monthly";
  const departments = useQuery({
    queryKey: ["departments", "report-options", user?.id], enabled: !!user && report !== "employees",
    queryFn: ({ signal }) => readApi<DepartmentOption[]>("/reports/department-options", signal),
  });
  const result = useQuery({
    queryKey: ["reports", filters], enabled: !!filters,
    queryFn: ({ signal }) => {
      if (!filters) return [];
      const { report, departmentId, employeeId, fromDate, toDate, date, month } = filters;
      const path = report === "employees" ? `employees/${employeeId}` : report;
      return readApi<ReportRow[]>(`/reports/${path}`, signal, {
        departmentId: departmentId || undefined,
        employeeId: report === "daily" || report === "monthly" ? employeeId || undefined : undefined,
        fromDate: fromDate || undefined, toDate: toDate || undefined,
        date: date || undefined, month: month || undefined,
      });
    },
  });
  const download = useMutation({
    mutationFn: async (parameters: Filters) => {
      const response = await apiClient.get<Blob>("/reports/export/monthly", {
        responseType: "blob", params: { month: parameters.month || undefined, departmentId: parameters.departmentId || undefined },
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = /filename="?([^";]+)"?/i.exec(String(response.headers["content-disposition"] ?? ""))?.[1]
        ?? `OT_Report${parameters.month ? `_${parameters.month}` : ""}.xlsx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const get = (key: string) => String(values.get(key) ?? "");
    const next = { report, date: get("date"), month: get("month"), fromDate: get("fromDate"),
      toDate: get("toDate"), departmentId: get("departmentId"), employeeId: get("employeeId") };
    if (next.fromDate && next.toDate && next.fromDate > next.toDate) {
      setValidation("The end date must follow the start date.");
      return;
    }
    setValidation("");
    if (canExport && report === "monthly" && (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "export") {
      download.mutate(next);
    } else if (JSON.stringify(filters) === JSON.stringify(next)) {
      void result.refetch();
    } else {
      setFilters(next);
    }
  }
  const columns: GridColDef[] = reportColumns[filters?.report ?? report].map(([field, headerName]) => ({
    field, headerName, flex: 1, minWidth: 115,
    valueFormatter: (value: string | number | undefined) => {
      if (typeof value === "number" && /minutes$/i.test(field)) return (value / 60).toFixed(2);
      return field === "status" ? statuses[value as keyof typeof statuses] ?? value : value;
    },
  }));
  return (
    <Stack spacing={2}>
      <PageHeader title="Reports" />
      {validation && <Alert severity="error">{validation}</Alert>}
      {result.isError && <Alert severity="error">{getErrorMessage(result.error)}</Alert>}
      {departments.isError && <Alert severity="error">{getErrorMessage(departments.error)}</Alert>}
      {download.isError && <Alert severity="error">{getErrorMessage(download.error)}</Alert>}
      <Paper component="form" onSubmit={submit} variant="outlined" sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
          <TextField select label="Report" value={report} sx={{ minWidth: 180 }}
            onChange={(event) => {
              setReport(event.target.value as Report);
              setFilters(null);
              setValidation("");
              download.reset();
            }}>
            {Object.entries(labels).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
          </TextField>
          {!range && <TextField key={report} type={report === "daily" ? "date" : "month"}
            name={report === "daily" ? "date" : "month"} label={report === "daily" ? "Date" : "Month"} 
            defaultValue={report === "daily" ? getTodayDate() : getCurrentMonth()} 
            slotProps={{ inputLabel: { shrink: true } }} />}
          {range && <TextField type="date" name="fromDate" label="From" defaultValue={getTodayDate()} slotProps={{ inputLabel: { shrink: true } }} />}
          {range && <TextField type="date" name="toDate" label="To" defaultValue={getTodayDate()} slotProps={{ inputLabel: { shrink: true } }} />}
          {report !== "employees" && <TextField select name="departmentId" label="Department" defaultValue=""
            sx={{ minWidth: 160 }}>
            <MenuItem value="">All departments</MenuItem>
            {(departments.data ?? []).map((item) => <MenuItem key={item.id} value={item.id}>{item.name} ({item.code})</MenuItem>)}
          </TextField>}
          {(report === "daily" || report === "monthly" || report === "employees") &&
            <TextField type="number" name="employeeId" label="Employee ID" required={report === "employees"}
              slotProps={{ htmlInput: { min: 1 } }} />}
          <Button type="submit" variant="contained">Run Report</Button>
          {report === "monthly" && canExport && <Button type="submit" value="export" disabled={download.isPending} variant="outlined">
            Export Excel
          </Button>}
        </Stack>
      </Paper>
      {filters && <DataGrid rows={(result.data ?? []).map((row, index) => ({ ...row, id: index + 1 }))}
        columns={columns} loading={result.isFetching} pageSizeOptions={[10, 25, 50, 100]}
        initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
        disableRowSelectionOnClick sx={{ height: 590 }} />}
    </Stack>
  );
}
