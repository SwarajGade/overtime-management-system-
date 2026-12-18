import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Stack, Typography } from "@mui/material";
import { apiClient } from "../../../services/apiClient";
import { permissionApi } from "../../permissions/api/permissionApi";
import { getErrorMessage } from "../../../utils/errorUtils";
import type { User } from "../types/user.types";

export default function UserPermissionsDialog({ user, onClose, onSaved }: { user: User; onClose: () => void; onSaved: () => void }) {
  const client = useQueryClient();
  const permissions = useQuery({ queryKey: ["permissions"], queryFn: ({ signal }) => permissionApi.list(signal) });
  const assigned = useQuery({ queryKey: ["user-permissions", user.id], queryFn: async () =>
    (await apiClient.get<{ data: number[] }>(`/users/${user.id}/permissions`)).data.data });
  const [selection, setSelection] = useState<number[] | null>(null);
  const [error, setError] = useState("");
  const selected = selection ?? assigned.data ?? [];
  const save = useMutation({ mutationFn: () => apiClient.put(`/users/${user.id}/permissions`, { permissionIds: selected }),
    onSuccess: async () => { await Promise.all([client.invalidateQueries({ queryKey: ["user-permissions", user.id] }), client.invalidateQueries({ queryKey: ["access"] })]); onSaved(); } });
  const groups = (permissions.data ?? []).filter(p => p.active).reduce<Record<string, typeof permissions.data>>((result, permission) => {
    (result[permission.moduleCode] ??= []).push(permission);
    return result;
  }, {});
  return <Dialog open fullWidth maxWidth="sm" onClose={save.isPending ? undefined : onClose}>
    <DialogTitle>Application rights for {user.fullName}</DialogTitle>
    <DialogContent><Stack spacing={1} sx={{ pt: 1 }}>
      <Typography color="text.secondary">Choose the actions this user may perform. Changes take effect on the next request.</Typography>
      {(error || permissions.isError || assigned.isError) && <Alert severity="error">{error || getErrorMessage(permissions.error ?? assigned.error)}</Alert>}
      {(permissions.isPending || assigned.isPending) && <CircularProgress size={24} />}
      {Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)).map(([module, items]) => <Stack key={module}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mt: 1 }}>{module.replaceAll("_", " ")}</Typography>
        {(items ?? []).map(p => <FormControlLabel key={p.id} label={p.name} control={<Checkbox checked={selected.includes(p.id)} onChange={(_, checked) => setSelection(current => {
          const values = current ?? assigned.data ?? []; return checked ? [...values, p.id] : values.filter(id => id !== p.id);
        })} />} />)}
      </Stack>)}
    </Stack></DialogContent>
    <DialogActions><Button onClick={onClose} disabled={save.isPending}>Cancel</Button><Button variant="contained" disabled={save.isPending || permissions.isPending || assigned.isPending} onClick={() => save.mutate(undefined, { onError: e => setError(getErrorMessage(e)) })}>Save rights</Button></DialogActions>
  </Dialog>;
}
