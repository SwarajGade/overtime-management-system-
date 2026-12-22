import { useState } from "react";
import { Alert, Box, Button, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import PageHeader from "../../components/common/PageHeader";
import { apiClient } from "../../services/apiClient";
import type { ApiResponse } from "../../types/api.types";
import { getErrorMessage } from "../../utils/errorUtils";
import { useAccess } from "../auth/hooks/useAccess";

interface Summary { id: number; workDate: string; departmentName: string; employeeCount: number; verified: boolean }
interface EmployeeLine {
  itemId: number; employeeCode: string; employeeName: string;
  plannedMinutes: number; monthlySalaryInr: number | null; completedMinutes: number | null; earningsInr: number | null;
  plannedStartAt: string; plannedEndAt: string; actualLoginAt: string | null; actualLogoutAt: string | null
}
interface Detail { requestId: number; workDate: string; departmentName: string; verified: boolean; employees: EmployeeLine[] }
interface ImportLine {
  itemId: number; employeeCode: string; employeeName: string; loginAt: string; logoutAt: string;
  completedMinutes: number; earningsInr: number
}
interface ImportPreview { employees: ImportLine[]; errors: string[] }

async function read<T>(path: string): Promise<T> {
  return (await apiClient.get<ApiResponse<T>>(path)).data.data;
}

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export default function OvertimeVerificationPage() {
  const access = useAccess();
  const canUpdate = access.data?.permissions.includes("OT_VERIFICATION_UPDATE") ?? false;
  const canViewSalary = access.data?.permissions.includes("EMPLOYEE_SALARY_VIEW") ?? false;
  const client = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | "">("");
  const [hours, setHours] = useState<Record<number, string>>({});
  const [notice, setNotice] = useState("");
  const [validationError, setValidationError] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const requests = useQuery({
    queryKey: ["verification", "requests"],
    queryFn: () => read<Summary[]>("/verification")
  });
  const detail = useQuery({
    queryKey: ["verification", selectedId], enabled: selectedId !== "",
    queryFn: () => read<Detail>(`/verification/${selectedId}`)
  });
  const importFile = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return (await apiClient.post<ApiResponse<ImportPreview>>(`/verification/${selectedId}/import`, form)).data.data;
    }, onSuccess: result => {
      setPreview(result);
      setHours(Object.fromEntries(result.employees.map(line => [line.itemId, String(line.completedMinutes / 60)])));
      setValidationError("");
    }
  });
  const verify = useMutation({
    mutationFn: async (lines: { itemId: number; completedMinutes: number; actualLoginAt?: string; actualLogoutAt?: string }[]) => {
      await apiClient.post(`/verification/${selectedId}`, { employees: lines });
    },
    onSuccess: async () => {
      setNotice("Completed OT and earnings verified.");
      setSelectedId("");
      setHours({});
      setPreview(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: ["verification"] }),
        client.invalidateQueries({ queryKey: ["dashboard"] }),
        client.invalidateQueries({ queryKey: ["reports"] }),
      ]);
    },
  });
  const exportExcel = useMutation({
    mutationFn: async (requestId: number) => {
      const { data } = await apiClient.get<Blob>(
        `/verification/${requestId}/export`,
        { responseType: "blob" }
      );

      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ot-verification-${requestId}.xlsx`;

      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    },
  });

  function submit() {
    if (!detail.data) return;
    if (preview?.errors.length) { setValidationError("Resolve the Excel import errors before verifying."); return; }
    const lines = detail.data.employees.map(employee => {
      const value = Number(hours[employee.itemId]);
      const imported = preview?.employees.find(line => line.itemId === employee.itemId);
      return {
        itemId: employee.itemId, completedMinutes: Math.round(value * 60),
        actualLoginAt: imported?.loginAt, actualLogoutAt: imported?.logoutAt
      };
    });
    if (detail.data.employees.some(employee => hours[employee.itemId] === undefined || hours[employee.itemId].trim() === "")
      || lines.some(line => !Number.isFinite(line.completedMinutes) || line.completedMinutes < 0 || line.completedMinutes >= 1440)) {
      setValidationError("Enter valid completed hours for every employee (0 to less than 24 hours).");
      return;
    }
    if (canViewSalary && detail.data.employees.some(employee => employee.monthlySalaryInr === null)) {
      setValidationError("Set monthly salary for every employee before verification.");
      return;
    }
    setValidationError("");
    verify.mutate(lines);
  }

  return <Stack spacing={2}>
    <PageHeader title="OT Verification" />
    <Typography color="text.secondary">Import Excel attendance or enter completed hours after final approval. Completed OT is the overlap of approved OT times and login/logout times. Earnings use monthly salary ÷ 208 × completed hours.</Typography>
    {notice && <Alert severity="success" onClose={() => setNotice("")}>{notice}</Alert>}
    {validationError && <Alert severity="error">{validationError}</Alert>}
    {(requests.error || detail.error || verify.error || importFile.error) && <Alert severity="error">{getErrorMessage(requests.error || detail.error || verify.error || importFile.error)}</Alert>}
    <TextField select label="Approved OT requests" value={selectedId} disabled={requests.isPending || verify.isPending}
      onChange={event => { setSelectedId(event.target.value ? Number(event.target.value) : ""); setHours({}); setPreview(null); setValidationError(""); }}>
      <MenuItem value="">Select request</MenuItem>
      {(requests.data ?? []).map(request => <MenuItem key={request.id} value={request.id}>
        #{request.id} · {request.workDate} · {request.departmentName} · {request.employeeCount} employees · {request.verified ? "Verified" : "Awaiting verification"}
      </MenuItem>)}
    </TextField>
    {requests.isSuccess && requests.data.length === 0 && <Alert severity="info">No approved requests are available for verification.</Alert>}
    {detail.data && <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Typography variant="h6">Request #{detail.data.requestId} · {detail.data.workDate} · {detail.data.departmentName}</Typography>
        {detail.data?.verified && (
          <Button
            variant="outlined"
            disabled={exportExcel.isPending || detail.isFetching}
            onClick={() => {
              if (detail.data?.verified) {
                exportExcel.mutate(detail.data.requestId);
              }
            }}
          >
            {exportExcel.isPending ? "Exporting…" : "Export Excel"}
          </Button>
        )}

        {exportExcel.isError && (
          <Alert severity="error">Could not download the OT verification report.</Alert>
        )}
        {!detail.data.verified && canUpdate && <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button variant="outlined" component="label" disabled={importFile.isPending}>
            {importFile.isPending ? "Reading Excel..." : "Import login/logout Excel"}
            <input type="file" hidden accept=".xlsx" onChange={event => {
              const file = event.target.files?.[0];
              if (file) importFile.mutate(file);
              event.target.value = "";
            }} />
          </Button>
          <Button variant="text" onClick={async () => {
            try {
              const response = await apiClient.get(`/verification/${selectedId}/template`, { responseType: "blob" });
              const url = URL.createObjectURL(response.data as Blob);
              const link = document.createElement("a");
              link.href = url; link.download = `ot-attendance-${selectedId}.xlsx`; link.click();
              window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            } catch (error) { setValidationError(getErrorMessage(error)); }
          }}>Download Excel template</Button>
          {preview && <Button onClick={() => { setPreview(null); setHours({}); }}>Clear import</Button>}
        </Stack>}
        {preview && <Alert severity={preview.errors.length ? "warning" : "success"}>
          Matched {preview.employees.length} employee(s). {preview.errors.length ? `${preview.errors.length} issue(s) need correction.` : "Review the calculated hours and earnings before verifying."}
        </Alert>}
        {preview?.errors.map((error, index) => <Alert key={`${index}-${error}`} severity="error">{error}</Alert>)}
        {detail.data.employees.map(employee => {
          const completed = Number(hours[employee.itemId]);
          const imported = preview?.employees.find(line => line.itemId === employee.itemId);
          const earnings = employee.monthlySalaryInr === null || hours[employee.itemId] === undefined || !Number.isFinite(completed)
            ? null : employee.monthlySalaryInr / 208 * completed;
          return <Box key={employee.itemId} sx={{
            display: "grid", gap: 2, alignItems: "center",
            gridTemplateColumns: { xs: "1fr", md: "minmax(180px,2fr) repeat(3,minmax(130px,1fr))" }
          }}>
            <Box><Typography sx={{ fontWeight: 600 }}>{employee.employeeName}</Typography><Typography variant="body2" color="text.secondary">{employee.employeeCode}</Typography>
              {(imported || employee.actualLoginAt) && <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                Login: {(imported?.loginAt ?? employee.actualLoginAt)?.replace("T", " ")} · Logout: {(imported?.logoutAt ?? employee.actualLogoutAt)?.replace("T", " ")}
              </Typography>}</Box>
            <Typography>Planned: {(employee.plannedMinutes / 60).toFixed(2)} hrs</Typography>
            <TextField type="number" size="small" label="Completed hours" value={detail.data?.verified ? ((employee.completedMinutes ?? 0) / 60).toFixed(2) : hours[employee.itemId] ?? ""}
              disabled={!canUpdate || verify.isPending || detail.data?.verified || !!preview} onChange={event => setHours(current => ({ ...current, [employee.itemId]: event.target.value }))}
              slotProps={{ htmlInput: { min: 0, max: 23.98, step: 0.25 } }} />
            <Typography>{!canViewSalary ? "Earnings restricted" : employee.monthlySalaryInr === null ? "Salary missing" : `Earned: ${detail.data?.verified ? money.format(employee.earningsInr ?? 0) : earnings === null ? "—" : money.format(earnings)}`}</Typography>
          </Box>;
        })}
        {!detail.data.verified && canUpdate && <Button variant="contained" onClick={submit} disabled={verify.isPending || detail.isFetching || importFile.isPending || !!preview?.errors.length}>Verify completed OT</Button>}
      </Stack>
    </Paper>}
  </Stack>;
}
