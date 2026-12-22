import { useState } from "react";
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem,
  Paper, Stack, TextField, Typography,
} from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link , useSearchParams } from "react-router-dom";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import PageHeader from "../../components/common/PageHeader";
import { apiClient } from "../../services/apiClient";
import type { PageResponse } from "../../types/api.types";
import { getErrorMessage } from "../../utils/errorUtils";
import { useAccess } from "../auth/hooks/useAccess";
import { getTodayDate } from "../../utils/dateUtils";

import { readApi, statuses, type OvertimeRequest } from "./overtimeApi";


type Mode = "supervisor" | "production" | "general-manager" | "management";
type Action = "submit" | "delete" | "APPROVED" | "REJECTED";
interface History {
  id: number;
  approverName: string;
  approvalLevel: string;
  decision: "APPROVED" | "REJECTED";
  remarks: string | null;
  decidedAt: string;
}

const titles = {
  supervisor: "My OT Requests", production: "Production Approvals",
  "general-manager": "General Manager Approvals", management: "Final Approvals"
};

export default function OvertimeRequestsPage({ mode }: { mode: Mode }) {
  const access = useAccess();
  const canCreate = access.data?.permissions.includes("OT_REQUEST_CREATE") ?? false;
  const canUpdate = access.data?.permissions.includes("OT_REQUEST_UPDATE") ?? false;
  const canSubmit = access.data?.permissions.includes("OT_REQUEST_SUBMIT") ?? false;
  const approvalPrefix = mode === "production" ? "OT_PRODUCTION"
    : mode === "general-manager" ? "OT_GENERAL_MANAGER" : "OT_MANAGEMENT";
  const canApprove = access.data?.permissions.includes(`${approvalPrefix}_APPROVE`) ?? false;
  const canReject = access.data?.permissions.includes(`${approvalPrefix}_REJECT`) ?? false;
  const client = useQueryClient();
  const [pagination, setPagination] = useState({ page: 0, pageSize: 20 });
  const [searchParams] = useSearchParams();
  const requestedStatus = searchParams.get("status");
  const [filter, setFilter] = useState(() => {
    if (mode !== "supervisor") return "pending";
    return requestedStatus && Object.prototype.hasOwnProperty.call(statuses, requestedStatus) ? requestedStatus : "";
  });
  const [fromDate, setFromDate] = useState(() =>
    mode === "supervisor" ? searchParams.get("fromDate") ?? getTodayDate() : getTodayDate()
  );
  const [toDate, setToDate] = useState(() =>
    mode === "supervisor" ? searchParams.get("toDate") ?? getTodayDate() : getTodayDate()
  ); const [selected, setSelected] = useState<number | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [remarks, setRemarks] = useState("");
  const [notice, setNotice] = useState("");
  const approval = mode !== "supervisor";
  const base = `/approvals/${mode}`;
  const path = approval ? `${base}/${filter === "pending" ? "pending" : "requests"}` : "/overtime/my-requests";
  const requests = useQuery({
    queryKey: ["overtime", path, filter, fromDate, toDate, pagination], placeholderData: keepPreviousData,
    enabled: !fromDate || !toDate || fromDate <= toDate,
    queryFn: ({ signal }) => readApi<PageResponse<OvertimeRequest>>(path, signal, {
      page: pagination.page, size: pagination.pageSize, sort: "id,desc",
      status: filter && filter !== "pending" ? filter : undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    }),
  });
  const detail = useQuery({
    queryKey: ["overtime", "detail", selected], enabled: selected !== null,
    queryFn: ({ signal }) => readApi<OvertimeRequest>(`/overtime/${selected}`, signal),
  });
  const history = useQuery({
    queryKey: ["overtime", "history", selected], enabled: selected !== null && detail.isSuccess && detail.data.status !== "DRAFT",
    queryFn: ({ signal }) => readApi<History[]>(`/approvals/history/${selected}`, signal),
  });
  const mutation = useMutation({
    mutationFn: async ({ id, decision }: { id: number; decision: Action }) => {
      if (decision === "submit") await apiClient.post(`/overtime/${id}/submit`);
      else if (decision === "delete") await apiClient.delete(`/overtime/${id}`);
      else await apiClient.post(`${base}/${id}/decision`, { decision, remarks: remarks.trim() || null });
    },
    onSuccess: async (_, { decision }) => {
      const messages = { submit: "Request submitted.", delete: "Draft deleted.", APPROVED: "Request approved.", REJECTED: "Request rejected." };
      setNotice(messages[decision]);
      setAction(null);
      setSelected(null);
      setPagination((model) => ({ ...model, page: 0 }));
      await Promise.all([
        client.invalidateQueries({ queryKey: ["overtime"] }),
        client.invalidateQueries({ queryKey: ["dashboard"] }),
        client.invalidateQueries({ queryKey: ["reports"] }),
      ]);
    },
  });

  function openRequest(id: number) {
    mutation.reset();
    setAction(null);
    setRemarks("");
    setSelected(id);
  }

  const columns: GridColDef<OvertimeRequest>[] = [
    { field: "id", headerName: "ID", width: 85 },
    { field: "workDate", headerName: "Work Date", width: 125 },
    { field: "departmentName", headerName: "Department", flex: 1, minWidth: 150 },
    { field: "supervisorName", headerName: "Supervisor", width: 145 },
    { field: "status", headerName: "Status", width: 220, valueFormatter: (value: keyof typeof statuses) => statuses[value] },
    {
      field: "totalEmployees", headerName: "Employees", width: 220,
      renderCell: ({ row, hasFocus }) => {
        const firstEmployee = row.employees[0];
        if (!firstEmployee) return row.totalEmployees || "—";
        const remaining = row.totalEmployees - 1;
        return <Button size="small" tabIndex={hasFocus ? 0 : -1}
          title={firstEmployee.employeeName}
          aria-label={`View ${row.totalEmployees} employees on request ${row.id}`}
          onClick={() => openRequest(row.id)}
          sx={{ maxWidth: "100%", textTransform: "none", gap: 1 }}>
          <Typography component="span" variant="inherit" noWrap sx={{ minWidth: 0 }}>
            {firstEmployee.employeeName}
          </Typography>
          {remaining > 0 && <span style={{ flexShrink: 0 }}>+{remaining}</span>}
        </Button>;
      }
    },
    { field: "totalOvertimeMinutes", headerName: "OT Hours", width: 100, valueFormatter: (value: number) => (value / 60).toFixed(2) },
    {
      field: "actions", headerName: "Actions", width: 100, renderCell: ({ row }) =>
        <Button aria-label={`Review request ${row.id}`} onClick={() => openRequest(row.id)}>Review</Button>
    },
  ];
  const request = detail.data;
  const draft = !approval && request?.status === "DRAFT";
  const pendingStatus = mode === "production" ? "PENDING_PRODUCTION_APPROVAL"
    : mode === "general-manager" ? "PENDING_GENERAL_MANAGER_APPROVAL"
      : "PENDING_MANAGEMENT_APPROVAL";
  const canDecide = approval && request?.status === pendingStatus;
  const confirmDraft = action === "submit" || action === "delete";
  const decisionAction = action === "APPROVED" || action === "REJECTED";

  return (
    <>
      <PageHeader title={titles[mode]} actions={!approval && canCreate &&
        <Button component={Link} to="/overtime/create" variant="contained">Create Overtime</Button>} />
      <Stack spacing={2}>
        {notice && <Alert severity="success" onClose={() => setNotice("")}>{notice}</Alert>}
        {requests.isError && <Alert severity="error" action={<Button onClick={() => requests.refetch()}>Retry</Button>}>
          {getErrorMessage(requests.error)}</Alert>}
        <Paper variant="outlined" sx={{ p: 2, minWidth: 0 }}>
          {fromDate && toDate && fromDate > toDate && (
            <Alert severity="error" sx={{ mb: 2 }}>The end date must follow the start date.</Alert>
          )}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
            <TextField select label="Status" value={filter} size="small" sx={{ minWidth: 240 }}
              onChange={(event) => {
                setFilter(event.target.value);
                setPagination((model) => ({ ...model, page: 0 }));
              }}>
              {approval && <MenuItem value="pending">Pending my approval</MenuItem>}
              <MenuItem value="">All requests</MenuItem>
              {Object.entries(statuses).filter(([value]) => !approval || value !== "DRAFT")
                .map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
            </TextField>
            <TextField type="date" label="From" size="small" value={fromDate}
              slotProps={{ inputLabel: { shrink: true } }} onChange={(event) => {
                setFromDate(event.target.value);
                setPagination((model) => ({ ...model, page: 0 }));
              }} />
            <TextField type="date" label="To" size="small" value={toDate}
              slotProps={{ inputLabel: { shrink: true } }} onChange={(event) => {
                setToDate(event.target.value);
                setPagination((model) => ({ ...model, page: 0 }));
              }} />
          </Stack>
          <DataGrid rows={requests.data?.content ?? []} columns={columns} loading={requests.isFetching}
            rowCount={requests.data?.totalElements ?? 0} paginationMode="server" paginationModel={pagination}
            onPaginationModelChange={setPagination} pageSizeOptions={[10, 20, 50, 100]}
            disableColumnSorting disableColumnFilter disableColumnMenu disableRowSelectionOnClick sx={{ height: 560 }} />
        </Paper>
      </Stack>
      <Dialog open={selected !== null} fullWidth maxWidth="md" onClose={() => !mutation.isPending && setSelected(null)}>
        <DialogTitle>Overtime Request #{selected}</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            {detail.isPending && <Typography>Loading request…</Typography>}
            {detail.isError && <Alert severity="error">{getErrorMessage(detail.error)}</Alert>}
            {mutation.isError && <Alert severity="error">{getErrorMessage(mutation.error)}</Alert>}
            {request && <>
              <Typography>{request.departmentName} · {request.workDate} · {statuses[request.status]}</Typography>
              <Typography>Supervisor: {request.supervisorName}</Typography>
              {request.employees.map((item) => (
                <Paper key={item.id} variant="outlined" sx={{ p: 2 }}>
                  <Typography sx={{ fontWeight: 600 }}>{item.employeeName} ({item.employeeCode})</Typography>
                  <Typography>{item.otStartAt.replace("T", " ")} – {item.otEndAt.replace("T", " ")} · {item.otMinutes} min</Typography>
                  <Typography>{item.reason}</Typography>
                </Paper>
              ))}
              {history.isError && <Alert severity="error">{getErrorMessage(history.error)}</Alert>}
              {!!history.data?.length && <Stack spacing={1}>
                <Typography variant="h6">Approval History</Typography>
                {history.data.map((record) => <Typography key={record.id}>
                  {record.approverName} · {record.approvalLevel} · {record.decision === "APPROVED" ? "Approved" : "Rejected"}
                  {" · "}{new Date(record.decidedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                  {record.remarks && ` · ${record.remarks}`}
                </Typography>)}
              </Stack>}
              {canDecide && decisionAction && <TextField label="Remarks" value={remarks}
                required={action === "REJECTED"} multiline minRows={2}
                onChange={(event) => setRemarks(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 1000 } }} />}
            </>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={mutation.isPending} onClick={() => setSelected(null)}>Close</Button>
          {draft && canUpdate && <>
            <Button component={Link} to={`/overtime/${request.id}/edit`}>Edit Draft</Button>
            <Button color="error" onClick={() => setAction("delete")}>Delete Draft</Button>
          </>}
          {draft && canSubmit && <Button variant="contained" onClick={() => setAction("submit")}>Submit</Button>}
          {canDecide && !decisionAction && <>
            {canReject && <Button color="error" onClick={() => setAction("REJECTED")}>Reject</Button>}
            {canApprove && <Button variant="contained" onClick={() => setAction("APPROVED")}>Approve</Button>}
          </>}
          {canDecide && decisionAction && <Button variant="contained"
            disabled={mutation.isPending || (action === "REJECTED" && !remarks.trim())}
            onClick={() => mutation.mutate({ id: request.id, decision: action })}>
            {action === "APPROVED" ? "Confirm Approval" : "Confirm Rejection"}
          </Button>}
          {canDecide && decisionAction && <Button disabled={mutation.isPending} onClick={() => setAction(null)}>Back</Button>}
        </DialogActions>
      </Dialog>
      <ConfirmDialog open={confirmDraft} title={action === "delete" ? "Delete Draft" : "Submit Request"}
        message={action === "delete" ? "Permanently delete this draft?" : "Submit this draft for production approval?"}
        confirmLabel={action === "delete" ? "Delete" : "Submit"} loading={mutation.isPending}
        onCancel={() => setAction(null)} onConfirm={() => {
          if (request && confirmDraft) mutation.mutate({ id: request.id, decision: action }, { onError: () => setAction(null) });
        }} />
    </>
  );
}
