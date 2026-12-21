import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, MenuItem, Paper, Stack, Switch, TextField, Typography } from "@mui/material";
import { flowApi, type OutpassCheckpoint } from "../flowApi";
import { getErrorMessage } from "../../../utils/errorUtils";
import { useAccess } from "../../auth/hooks/useAccess";

const types = ["CHECKING_CENTRE", "INTERNAL_GATE", "EXIT_GATE", "ENTRY_GATE", "ENTRY_EXIT_GATE"];
export default function OutpassCheckpointsPage() {
  const client = useQueryClient();
  const access = useAccess();
  const canManage = !!access.data?.permissions.includes("OUTPASS_CHECKPOINT_MANAGE");
  const checkpoints = useQuery({ queryKey: ["outpass", "checkpoints"], queryFn: flowApi.checkpoints });
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState(types[0]);
  const [editing, setEditing] = useState<OutpassCheckpoint | null>(null);
  const [error, setError] = useState("");
  const create = useMutation({ mutationFn: flowApi.createCheckpoint, onSuccess: async () => { await client.invalidateQueries({ queryKey: ["outpass", "checkpoints"] }); setCode(""); setName(""); } });
  const update = useMutation({ mutationFn: ({ id, body }: { id: number; body: { code: string; name: string; checkpointType: string; version: number } }) => flowApi.updateCheckpoint(id, body),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["outpass", "checkpoints"] }); setEditing(null); setCode(""); setName(""); } });
  const status = useMutation({ mutationFn: ({ id, active, version }: { id: number; active: boolean; version: number }) => flowApi.checkpointStatus(id, active, version),
    onSuccess: () => client.invalidateQueries({ queryKey: ["outpass", "checkpoints"] }) });
  return <Stack spacing={2}>
    <Typography variant="h4" sx={{ fontWeight: 700 }}>Outpass Checkpoints</Typography>
    <Typography color="text.secondary">Add the checking centre and the gates used for OUT and IN records.</Typography>
    {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
    {canManage && <Paper variant="outlined" sx={{ p: 2, maxWidth: 700 }}>
      <Stack spacing={2} component="form" onSubmit={async e => { e.preventDefault(); setError(""); try { if (editing) await update.mutateAsync({ id: editing.id, body: { code: code.trim().toUpperCase(), name: name.trim(), checkpointType: type, version: editing.version } }); else await create.mutateAsync({ code: code.trim().toUpperCase(), name: name.trim(), checkpointType: type }); } catch (err) { setError(getErrorMessage(err)); } }}>
        <TextField required label="Code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} />
        <TextField required label="Name" value={name} onChange={e => setName(e.target.value)} />
        <TextField select label="Type" value={type} onChange={e => setType(e.target.value)}>{types.map(t => <MenuItem key={t} value={t}>{t.replaceAll("_", " ")}</MenuItem>)}</TextField>
        <Stack direction="row" spacing={1}><Button type="submit" variant="contained" disabled={create.isPending || update.isPending}>{editing ? "Save checkpoint" : "Add checkpoint"}</Button>{editing && <Button onClick={() => { setEditing(null); setCode(""); setName(""); }}>Cancel edit</Button>}</Stack>
      </Stack>
    </Paper>}
    {(checkpoints.data ?? []).map(cp => <Paper key={cp.id} variant="outlined" sx={{ p: 2, maxWidth: 700 }}>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}><div><Typography sx={{ fontWeight: 600 }}>{cp.name} ({cp.code})</Typography><Typography color="text.secondary">{cp.checkpointType.replaceAll("_", " ")}</Typography></div>
        {canManage && <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><Button onClick={() => { setEditing(cp); setCode(cp.code); setName(cp.name); setType(cp.checkpointType); }}>Edit</Button><Switch checked={cp.active} disabled={status.isPending} onChange={async (_, active) => { setError(""); try { await status.mutateAsync({ id: cp.id, active, version: cp.version }); } catch (err) { setError(getErrorMessage(err)); } }} /></Stack>}
      </Stack>
    </Paper>)}
  </Stack>;
}
