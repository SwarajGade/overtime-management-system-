import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Stack, Typography } from "@mui/material";
import { permissionApi } from "../../permissions/api/permissionApi";
import { roleApi } from "../api/roleApi";
import { getErrorMessage } from "../../../utils/errorUtils";
import type { Role } from "../types/role.types";
import type { Permission } from "../../permissions/types/permission.types";

export default function RolePermissionsDialog({ role, onClose, onSaved }: { role: Role; onClose: () => void; onSaved: () => void }) {
  const client = useQueryClient();
  const catalog = useQuery({ queryKey: ["permissions"], queryFn: ({ signal }) => permissionApi.list(signal) });
  const assigned = useQuery({ queryKey: ["roles", role.id, "permissions"], queryFn: ({ signal }) => roleApi.getPermissionIds(role.id, signal) });
  const [selection, setSelection] = useState<number[] | null>(null);
  const selected = selection ?? assigned.data ?? [];
  const [error, setError] = useState("");
  const groups = useMemo(() => (catalog.data ?? []).filter(p => p.active).reduce<Record<string, Permission[]>>((result, permission) => {
    (result[permission.moduleCode] ??= []).push(permission);
    return result;
  }, {}), [catalog.data]);
  const save = useMutation({ mutationFn: () => roleApi.assignPermissions(role.id, selected, role.version), onSuccess: async () => {
    await Promise.all([client.invalidateQueries({ queryKey: ["roles"] }), client.invalidateQueries({ queryKey: ["access"] })]); onSaved();
  }});
  const toggle = (ids: number[], checked: boolean) => setSelection(current => {
    const values = current ?? assigned.data ?? [];
    return checked ? [...new Set([...values, ...ids])] : values.filter(id => !ids.includes(id));
  });
  return <Dialog open onClose={save.isPending ? undefined : onClose} fullWidth maxWidth="md">
    <DialogTitle>Permissions for {role.name}</DialogTitle>
    <DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
      {(catalog.isError || assigned.isError || error) && <Alert severity="error">{error || getErrorMessage(catalog.error ?? assigned.error)}</Alert>}
      {(catalog.isPending || assigned.isPending) && <CircularProgress size={24} />}
      {Object.entries(groups).map(([module, permissions]) => {
        const group = permissions ?? [];
        const ids = group.map(p => p.id);
        return <Stack key={module} spacing={0.5}><FormControlLabel control={<Checkbox checked={ids.length > 0 && ids.every(id => selected.includes(id))} indeterminate={ids.some(id => selected.includes(id)) && !ids.every(id => selected.includes(id))} onChange={(_, checked) => toggle(ids, checked)} />} label={<Typography sx={{ fontWeight: 600 }}>{module.replaceAll("_", " ")}</Typography>} />
          <Stack sx={{ pl: 4, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" } }}>{group.map(p => <FormControlLabel key={p.id} control={<Checkbox checked={selected.includes(p.id)} onChange={(_, checked) => toggle([p.id], checked)} />} label={p.name} />)}</Stack>
        </Stack>;
      })}
    </Stack></DialogContent>
    <DialogActions><Button onClick={onClose} disabled={save.isPending}>Cancel</Button><Button variant="contained" disabled={save.isPending || catalog.isPending || assigned.isPending} onClick={() => { setError(""); save.mutate(undefined, { onError: e => setError(getErrorMessage(e)) }); }}>Save Permissions</Button></DialogActions>
  </Dialog>;
}
