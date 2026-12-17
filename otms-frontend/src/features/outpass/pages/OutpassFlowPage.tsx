import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Paper, Stack, TextField, Typography
} from "@mui/material";
import { useAccess } from "../../auth/hooks/useAccess";
import { useActiveOutpassTypes } from "../hooks/useOutPassTypes";
import { flowApi, type OutpassRequest } from "../flowApi";
import { getErrorMessage } from "../../../utils/errorUtils";
import OutpassPrintDialog from "../components/OutpassPrintDialog";
import OutpassGateScanner from "../components/OutpassGateScanner";

type Mode = "create" | "requests" | "approvals" | "verification" | "gate" | "outside" | "reports";
const labels: Record<Mode, string> = {
  create: "Create Outpass", requests: "Outpass Requests", approvals: "Outpass Approvals",
  verification: "Checking Centre", gate: "Gate Entry / Exit", outside: "Currently Outside", reports: "Outpass Reports",
};
const formatTime = (value: string | null) => value ? new Date(value).toLocaleString() : "—";
const dateInput = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

function OutpassFlowContent({ mode }: { mode: Mode }) {
  const access = useAccess();
  const permissions = access.data?.permissions ?? [];
  const has = (code: string) => permissions.includes(code);
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [fromDate, setFromDate] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 14); return dateInput(d); });
  const [toDate, setToDate] = useState(() => dateInput(new Date()));
  const [employeeCode, setEmployeeCode] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [typeId, setTypeId] = useState("");
  const [minutes, setMinutes] = useState("");
  const [reason, setReason] = useState("");
  const [selected, setSelected] = useState<OutpassRequest | null>(null);
  const [printData, setPrintData] = useState<OutpassRequest | null>(null);
  const [checkpointId, setCheckpointId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const employees = useQuery({ queryKey: ["outpass", "employees", search], queryFn: () => flowApi.employees(search), enabled: mode === "create" });
  const types = useActiveOutpassTypes(mode === "create");
  const checkpoints = useQuery({
    queryKey: ["outpass", "checkpoints"], queryFn: flowApi.checkpoints,
    enabled: has("OUTPASS_VERIFY") || has("OUTPASS_GATE")
  });
  const forcedStatus = mode === "approvals" ? "PENDING_APPROVAL" : mode === "verification" ? "APPROVED"
    : mode === "outside" ? "EXITED" : status || undefined;
  const requests = useQuery({
    queryKey: ["outpass", "requests", forcedStatus, page, mode === "reports" ? fromDate : "", mode === "reports" ? toDate : "", mode === "reports" ? employeeCode : ""],
    queryFn: () => flowApi.requests(forcedStatus, page, mode === "reports" ? fromDate : undefined, mode === "reports" ? toDate : undefined, mode === "reports" ? employeeCode : undefined), enabled: mode !== "create"
  });
  // const issue = useMutation({
  //   mutationFn: flowApi.issue, onSuccess: async (pass) => {
  //     await client.invalidateQueries({ queryKey: ["outpass"] });
  //     setMessage(`Outpass ${pass.passNumber} issued`); setSelected(pass);
  //   }
  // });
  const issue = useMutation({
    mutationFn: flowApi.issue, onSuccess: (pass) => {
      setMessage(
        `Outpass ${pass.passNumber} issued successfully`,
      );
      if (pass.status === "APPROVED") {
        setSelected(null);
        setPrintData(pass);
      } else {
        setSelected(pass);
      }
      setEmployeeId("");
      setTypeId("");
      setMinutes("");
      setReason("");
      setSearch("");
      void client.invalidateQueries({
        queryKey: ["outpass"],
      });
    },
  });
  const action = useMutation({
    mutationFn: ({ id, name, remarks, checkpoint }: { id: number; name: "approve" | "reject" | "verify" | "verify-reject" | "out" | "in" | "cancel"; remarks: string; checkpoint?: number }) => flowApi.act(id, name, remarks, checkpoint),
    onSuccess: async (pass) => { await client.invalidateQueries({ queryKey: ["outpass"] }); setSelected(pass); setMessage("Outpass updated"); }
  });
  const exportReport = useMutation({
    mutationFn: () => flowApi.export(fromDate, toDate, employeeCode), onSuccess: blob => {
      const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "outpass-report.xlsx"; link.click(); URL.revokeObjectURL(url);
    }
  });

  async function open(pass: OutpassRequest) {
    setError("");
    try { setCheckpointId(""); setSelected(await flowApi.request(pass.id)); } catch (e) { setError(getErrorMessage(e)); }
  }
  async function lookup() {
    setError("");
    try { setCheckpointId(""); setSelected(await flowApi.lookup(search)); } catch (e) { setError(getErrorMessage(e)); }
  }
  async function act(name: "approve" | "reject" | "verify" | "verify-reject" | "out" | "in" | "cancel") {
    if (!selected) return;
    const needsCheckpoint = ["verify", "verify-reject", "out", "in"].includes(name);
    if (needsCheckpoint && !checkpointId) { setError("Select the checking centre or gate first"); return; }
    const label = name.toUpperCase();
    if (!window.confirm(`Confirm ${label} for ${selected.passNumber}?`)) return;
    const remarks = ["reject", "verify-reject"].includes(name) ? window.prompt("Reason for rejection (required)") : "";
    if (remarks === null || ["reject", "verify-reject"].includes(name) && !remarks.trim()) return;
    setError("");
    try { await action.mutateAsync({ id: selected.id, name, remarks, checkpoint: checkpointId ? Number(checkpointId) : undefined }); } catch (e) { setError(getErrorMessage(e)); }
  }

  function printPass() {

    if (!selected) {
      return;
    }

    setPrintData(selected);
    setSelected(null);
  }

  const rows = requests.data ?? [];
  return <Stack spacing={2}>
    <Typography variant="h4" sx={{ fontWeight: 700 }}>{labels[mode]}</Typography>
    {message && <Alert severity="success" onClose={() => setMessage("")}>{message}</Alert>}
    {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
    {mode === "create" ? <Paper variant="outlined" sx={{ p: 3, maxWidth: 680 }}>
      <Stack spacing={2} component="form" onSubmit={async (e) => {
        e.preventDefault(); setError("");
        try { await issue.mutateAsync({ employeeId: Number(employeeId), passTypeId: Number(typeId), allowedMinutes: minutes ? Number(minutes) : null, reason }); }
        catch (err) { setError(getErrorMessage(err)); }
      }}>
        <TextField label="Search employee" value={search} onChange={e => setSearch(e.target.value)} />
        <TextField select required label="Employee" value={employeeId} onChange={e => setEmployeeId(e.target.value)}>
          {(employees.data ?? []).map(e => <MenuItem key={e.id} value={e.id}>{e.employeeCode} — {e.fullName} ({e.departmentName})</MenuItem>)}
        </TextField>
        <TextField select required label="Pass type" value={typeId} onChange={e => { setTypeId(e.target.value); const type = types.data?.find(t => t.id === Number(e.target.value)); setMinutes(type?.defaultDurationMinutes?.toString() ?? ""); }}>
          {(types.data ?? []).map(t => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
        </TextField>
        <TextField label="Allowed minutes" type="number" value={minutes} onChange={e => setMinutes(e.target.value)} helperText="Leave blank if this pass type has no fixed duration" />
        <TextField label="Purpose / reason" multiline minRows={2} value={reason} onChange={e => setReason(e.target.value)} />
        <Button type="submit" variant="contained" disabled={issue.isPending || !employeeId || !typeId}>Issue Outpass</Button>
      </Stack>
    </Paper> : <>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <TextField size="small" label="Scan or enter pass number" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === "Enter") void lookup(); }} />
        <Button onClick={() => void lookup()} disabled={!search.trim()}>Look up</Button>
        {(mode === "requests" || mode === "reports" || mode === "gate") && <TextField select size="small" label="Status" value={status} onChange={e => { setStatus(e.target.value); setPage(0); }} sx={{ minWidth: 180 }}>
          {["", "PENDING_APPROVAL", "APPROVED", "VERIFIED", "EXITED", "COMPLETED", "REJECTED", "CANCELLED"].map(s => <MenuItem key={s} value={s}>{s || "All"}</MenuItem>)}
        </TextField>}
      </Stack>
      {mode === "reports" && <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <TextField label="OUT date from" type="date" size="small" value={fromDate} onChange={e => { setFromDate(e.target.value); setPage(0); }} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField label="OUT date to" type="date" size="small" value={toDate} onChange={e => { setToDate(e.target.value); setPage(0); }} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField label="Employee code" size="small" value={employeeCode} onChange={e => { setEmployeeCode(e.target.value); setPage(0); }} />
        <Button onClick={() => { const d = new Date(); d.setDate(d.getDate() - 14); setFromDate(dateInput(d)); setToDate(dateInput(new Date())); setPage(0); }}>Last 15 days</Button>
        <Button disabled={exportReport.isPending || !fromDate || !toDate} onClick={async () => { setError(""); try { await exportReport.mutateAsync(); } catch (e) { setError(getErrorMessage(e)); } }}>Export Excel</Button>
      </Stack>}
      {requests.isError && <Alert severity="error">{getErrorMessage(requests.error)}</Alert>}
      <Paper variant="outlined" sx={{ overflowX: "auto" }}>
        <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", "th, td": { p: 1.5, borderBottom: "1px solid #e5e7eb", textAlign: "left", whiteSpace: "nowrap" } }}>
          <thead><tr><th>Pass</th><th>Employee</th><th>Department</th><th>Type</th><th>Status</th><th>OUT</th><th>IN</th><th>Overdue</th><th></th></tr></thead>
          <tbody>{rows.map(pass => <tr key={pass.id}><td>{pass.passNumber}</td><td>{pass.employeeCode} — {pass.employeeName}</td><td>{pass.departmentName}</td><td>{pass.passTypeName}</td><td><Chip size="small" label={pass.status} /></td><td>{formatTime(pass.outAt)}</td><td>{formatTime(pass.inAt)}</td><td>{pass.overdueMinutes == null ? "—" : `${pass.overdueMinutes} min`}</td><td><Button onClick={() => void open(pass)}>Open</Button></td></tr>)}</tbody>
        </Box>
        {!requests.isLoading && rows.length === 0 && <Typography sx={{ p: 2 }}>No outpasses found.</Typography>}
      </Paper>
      <Stack direction="row" spacing={1}><Button disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><Typography sx={{ alignSelf: "center" }}>Page {page + 1}</Typography><Button disabled={rows.length < 50} onClick={() => setPage(page + 1)}>Next</Button></Stack>
    </>}
    <Dialog open={!!selected} fullWidth maxWidth="md" onClose={() => setSelected(null)}>
      <DialogTitle>Outpass {selected?.passNumber}</DialogTitle>
      {selected && <DialogContent dividers><Stack spacing={1}>
        <Typography><b>Employee:</b> {selected.employeeCode} — {selected.employeeName}</Typography>
        <Typography><b>Department:</b> {selected.departmentName}</Typography>
        <Typography><b>Type:</b> {selected.passTypeName} ({selected.movementType})</Typography>
        <Typography><b>Status:</b> {selected.status}</Typography>
        <Typography><b>Reason:</b> {selected.reason || "—"}</Typography>
        <Typography><b>Allowed:</b> {selected.allowedMinutes == null ? "Unspecified" : `${selected.allowedMinutes} minutes`}</Typography>
        <Typography><b>Issued:</b> {formatTime(selected.issuedAt)}</Typography>
        <Typography><b>OUT:</b> {formatTime(selected.outAt)} · <b>Expected return:</b> {formatTime(selected.expectedReturnAt)}</Typography>
        <Typography><b>IN:</b> {formatTime(selected.inAt)} · <b>Actual:</b> {selected.actualMinutes == null ? "—" : `${selected.actualMinutes} minutes`} · <b>Overdue:</b> {selected.overdueMinutes == null ? "—" : `${selected.overdueMinutes} minutes`}</Typography>
        <Typography variant="h6" sx={{ pt: 1 }}>History</Typography>
        {(selected.events ?? []).map((ev, i) => <Typography key={i}>{formatTime(ev.eventAt)} — {ev.eventType} by {ev.actorName}{ev.checkpointName ? ` at ${ev.checkpointName}` : ""}{ev.remarks ? `: ${ev.remarks}` : ""}</Typography>)}
        {selected && (has("OUTPASS_VERIFY") || has("OUTPASS_GATE")) && <TextField select label="Checking centre / gate" value={checkpointId} onChange={e => setCheckpointId(e.target.value)} sx={{ mt: 2 }}>
          {(checkpoints.data ?? [])
            .filter(cp => {

              if (!cp.active) {
                return false;
              }

              if (selected.movementType === "INTERNAL") {

                return [
                  "INTERNAL_GATE",
                  "ENTRY_EXIT_GATE",
                ].includes(cp.checkpointType);
              }

              if (selected.status === "EXITED") {

                return [
                  "ENTRY_GATE",
                  "ENTRY_EXIT_GATE",
                ].includes(cp.checkpointType);
              }

              return [
                "EXIT_GATE",
                "ENTRY_EXIT_GATE",
              ].includes(cp.checkpointType);
            })
            .map(cp => (
              <MenuItem
                key={cp.id}
                value={cp.id}
              >
                {cp.name}
              </MenuItem>
            ))}        </TextField>}
      </Stack></DialogContent>}
      <DialogActions sx={{ flexWrap: "wrap" }}>
        {selected && has("OUTPASS_REQUEST_VIEW") && ["APPROVED", "VERIFIED"].includes(selected.status,) && (<Button onClick={printPass}> Print Pass </Button>)}
        {selected?.status === "PENDING_APPROVAL" && has("OUTPASS_APPROVE") && <><Button onClick={() => void act("approve")}>Approve</Button><Button color="error" onClick={() => void act("reject")}>Reject</Button></>}
        {selected?.status === "APPROVED" && selected.verificationRequired && has("OUTPASS_VERIFY") && <><Button onClick={() => void act("verify")}>Security check complete</Button><Button color="error" onClick={() => void act("verify-reject")}>Reject check</Button></>}
        {selected && (selected.status === "VERIFIED" || selected.status === "APPROVED" && !selected.verificationRequired) && has("OUTPASS_GATE") && <Button onClick={() => void act("out")}>Record OUT</Button>}
        {selected?.status === "EXITED" && has("OUTPASS_GATE") && <Button onClick={() => void act("in")}>Record IN</Button>}
        {selected && ["PENDING_APPROVAL", "APPROVED", "VERIFIED"].includes(selected.status) && has("OUTPASS_REQUEST_CREATE") && <Button color="error" onClick={() => void act("cancel")}>Cancel pass</Button>}
        <Button onClick={() => setSelected(null)}>Close</Button>
      </DialogActions>
    </Dialog>
    <OutpassPrintDialog
      key={printData?.id ?? "closed"}
      open={printData !== null}
      data={printData}
      onClose={() => setPrintData(null)}
    />
  </Stack>;
}

export default function OutpassFlowPage({
  mode,
}: {
  mode: Mode;
}) {

  if (mode === "gate") {
    return <OutpassGateScanner />;
  }

  return <OutpassFlowContent mode={mode} />;
}
