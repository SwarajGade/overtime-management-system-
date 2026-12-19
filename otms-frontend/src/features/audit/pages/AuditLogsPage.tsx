import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import PageHeader from "../../../components/common/PageHeader";
import { apiClient } from "../../../services/apiClient";
import { getErrorMessage } from "../../../utils/errorUtils";

interface AuditLog {
  id: number;
  actorUsername: string;
  action: string;
  targetType: string;
  targetId: number | null;
  details: string | null;
  occurredAt: string;
}
interface AuditPage { content: AuditLog[]; totalElements: number; }

export default function AuditLogsPage() {
  const [actor, setActor] = useState("");
  const [targetType, setTargetType] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const query = useQuery({ queryKey: ["audit-logs", actor, targetType, page, size], queryFn: async ({ signal }) =>
    (await apiClient.get<AuditPage>("/audit-logs", { params: { actor: actor || undefined, targetType: targetType || undefined, page, size }, signal })).data,
  });
  const columns: GridColDef<AuditLog>[] = [
    { field: "occurredAt", headerName: "Time", width: 190, valueFormatter: value => new Date(value as string).toLocaleString() },
    { field: "actorUsername", headerName: "Actor", minWidth: 130, flex: 1 },
    { field: "action", headerName: "Action", minWidth: 180, flex: 1 },
    { field: "targetType", headerName: "Target", width: 130 },
    { field: "targetId", headerName: "ID", width: 90 },
    { field: "details", headerName: "Details", minWidth: 220, flex: 1 },
  ];
  return <Stack spacing={3}>
    <Box><PageHeader title="Audit Logs" /><Typography variant="body2" color="text.secondary">Administrative and approval activity.</Typography></Box>
    {query.isError && <Alert severity="error" action={<Button onClick={() => void query.refetch()}>Retry</Button>}>{getErrorMessage(query.error)}</Alert>}
    <Paper variant="outlined" sx={{ p: 2, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr)) 100px" }, gap: 2 }}><TextField size="small" label="Actor username" value={actor} onChange={e => { setActor(e.target.value); setPage(0); }} /><TextField size="small" label="Target type" value={targetType} onChange={e => { setTargetType(e.target.value); setPage(0); }} /><Button onClick={() => { setActor(""); setTargetType(""); setPage(0); }}>Reset</Button></Paper>
    <Paper variant="outlined"><DataGrid rows={query.data?.content ?? []} columns={columns} loading={query.isPending} rowCount={query.data?.totalElements ?? 0} paginationMode="server" paginationModel={{ page, pageSize: size }} onPaginationModelChange={model => { setPage(model.page); setSize(model.pageSize); }} pageSizeOptions={[20, 50]} disableRowSelectionOnClick autoHeight /></Paper>
  </Stack>;
}
