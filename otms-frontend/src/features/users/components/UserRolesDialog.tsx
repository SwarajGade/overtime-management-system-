import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Stack } from "@mui/material";
import { apiClient } from "../../../services/apiClient";
import { getErrorMessage } from "../../../utils/errorUtils";
import { roleApi } from "../../roles/api/roleApi";
import type { User } from "../types/user.types";

export default function UserRolesDialog({ user, onClose, onSaved }: { user: User; onClose: () => void; onSaved: () => void }) {
  const client = useQueryClient();
  const roles = useQuery({ queryKey: ["roles"], queryFn: ({ signal }) => roleApi.getAll(undefined, undefined, signal) });
  const assigned = useQuery({ queryKey: ["user-roles", user.id], queryFn: async ({ signal }) => (await apiClient.get<number[]>(`/users/${user.id}/roles`, { signal })).data });
  const [selection, setSelection] = useState<number[] | null>(null);
  const selected = selection ?? assigned.data ?? [];
  const [error, setError] = useState("");
  const save = useMutation({ mutationFn: () => roleApi.assignRoles(user.id, { roleIds: selected }), onSuccess: async () => {
    await Promise.all([client.invalidateQueries({ queryKey: ["users"] }), client.invalidateQueries({ queryKey: ["user-roles", user.id] }), client.invalidateQueries({ queryKey: ["access"] })]);
    onSaved();
  }});
  return <Dialog open onClose={save.isPending ? undefined : onClose} fullWidth maxWidth="sm">
    <DialogTitle>Roles for {user.fullName}</DialogTitle>
    <DialogContent><Stack spacing={1} sx={{ pt: 1 }}>
      {(roles.isError || assigned.isError || error) && <Alert severity="error">{error || getErrorMessage(roles.error ?? assigned.error)}</Alert>}
      {(roles.isPending || assigned.isPending) && <CircularProgress size={24} />}
      {(roles.data ?? []).filter(role => role.active && role.code !== "SUPER_ADMIN").map(role => <FormControlLabel key={role.id} control={<Checkbox checked={selected.includes(role.id)} disabled={role.code === user.role} onChange={(_, checked) => setSelection(current => {
        const values = current ?? assigned.data ?? [];
        return checked ? [...values, role.id] : values.filter(id => id !== role.id);
      })} />} label={`${role.name}${role.code === user.role ? " (primary)" : ""}`} />)}
    </Stack></DialogContent>
    <DialogActions><Button onClick={onClose} disabled={save.isPending}>Cancel</Button><Button variant="contained" disabled={save.isPending || roles.isPending || assigned.isPending} onClick={() => { setError(""); save.mutate(undefined, { onError: e => setError(getErrorMessage(e)) }); }}>Save Roles</Button></DialogActions>
  </Dialog>;
}
