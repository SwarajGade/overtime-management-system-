import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Paper, Stack, Switch, TextField, Typography } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import PageHeader from "../../../components/common/PageHeader";
import { getErrorMessage } from "../../../utils/errorUtils";
import { permissionApi } from "../../permissions/api/permissionApi";
import type { EnterpriseApplication } from "../../auth/types/access.types";
import { applicationApi, type ApplicationUpdate } from "../api/applicationApi";
import { applicationIconOptions, applicationIcons } from "../config/applications";
import { useAccess } from "../../auth/hooks/useAccess";
import { SUPER_ADMIN_ROLE } from "../../../config/constants";

const empty = { code: "", name: "", description: "", iconIdentifier: "", displayOrder: 0 };
type Draft = typeof empty & Omit<ApplicationUpdate, "version">;

export default function ApplicationManagementPage() {
  const access = useAccess();
  const canCreate = access.data?.permissions.includes("APPLICATION_CREATE") ?? false;
  const canUpdate = access.data?.permissions.includes("APPLICATION_UPDATE") ?? false;
  const canManageAccess = access.data?.roles.includes(SUPER_ADMIN_ROLE) ?? false;
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["applications-admin"], queryFn: ({ signal }) => applicationApi.list(signal) });
  const permissions = useQuery({ queryKey: ["permissions"], queryFn: ({ signal }) => permissionApi.list(signal), enabled: canManageAccess });
  const [target, setTarget] = useState<EnterpriseApplication | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>({ ...empty, internalRoute: null, externalUrl: null, availability: "UPCOMING", active: true, showUpcomingToAll: true, requiredPermissions: [] });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const mutation = useMutation({ mutationFn: async () => {
    if (!target) throw new Error("No application selected");
    if (target === "new") return applicationApi.create({ code: draft.code.trim().toUpperCase(), name: draft.name.trim(), description: draft.description || null, iconIdentifier: draft.iconIdentifier || null, displayOrder: draft.displayOrder });
    return applicationApi.update(target.id, { ...draft, name: draft.name.trim(), description: draft.description || null, iconIdentifier: draft.iconIdentifier || null, internalRoute: draft.internalRoute || null, externalUrl: draft.externalUrl || null, version: target.version });
  }, onSuccess: async () => { await Promise.all([client.invalidateQueries({ queryKey: ["applications-admin"] }), client.invalidateQueries({ queryKey: ["access"] })]); setTarget(null); setSuccess("Application saved."); }});
  const edit = (app: EnterpriseApplication) => { setTarget(app); setError(""); setDraft({ code: app.code, name: app.name, description: app.description ?? "", iconIdentifier: app.iconIdentifier ?? "", internalRoute: app.internalRoute, externalUrl: app.externalUrl, displayOrder: app.displayOrder, availability: app.availability, active: app.active, showUpcomingToAll: app.showUpcomingToAll, requiredPermissions: app.requiredPermissions }); };
  const columns: GridColDef<EnterpriseApplication>[] = [
    { field: "code", headerName: "Code", minWidth: 170, flex: 1 },
    { field: "name", headerName: "Name", minWidth: 170, flex: 1 },
    { field: "availability", headerName: "Availability", width: 150, renderCell: ({ row }) => <Chip size="small" label={row.availability} color={row.availability === "ACTIVE" ? "success" : "default"} /> },
    { field: "active", headerName: "Enabled", width: 100, renderCell: ({ row }) => row.active ? "Yes" : "No" },
    { field: "displayOrder", headerName: "Order", width: 90 },
    { field: "actions", headerName: "Actions", width: 100, renderCell: ({ row }) => canUpdate ? <Button size="small" onClick={() => edit(row)}>Edit</Button> : null },
  ];
  return <Stack spacing={3}>
    <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }} spacing={2}><PageHeader title="Application Management" />{canCreate && <Button variant="contained" onClick={() => { setTarget("new"); setError(""); setDraft({ ...empty, internalRoute: null, externalUrl: null, availability: "UPCOMING", active: true, showUpcomingToAll: true, requiredPermissions: [] }); }}>Register Application</Button>}</Stack>
    <Typography color="text.secondary">Register applications and control their availability and permission requirements.</Typography>
    {query.isError && <Alert severity="error" action={<Button onClick={() => void query.refetch()}>Retry</Button>}>{getErrorMessage(query.error)}</Alert>}
    <Paper variant="outlined"><DataGrid rows={query.data ?? []} columns={columns} loading={query.isPending} autoHeight disableRowSelectionOnClick pageSizeOptions={[10, 25]} /></Paper>
    <Dialog open={!!target} onClose={mutation.isPending ? undefined : () => setTarget(null)} fullWidth maxWidth="sm"><DialogTitle>{target === "new" ? "Register Application" : "Edit Application"}</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField label="Code" value={draft.code} disabled={target !== "new"} onChange={e => setDraft({ ...draft, code: e.target.value })} required />
      <TextField label="Name" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} required />
      <TextField label="Description" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} multiline minRows={2} />
      <TextField select label="Icon" value={draft.iconIdentifier} onChange={e => setDraft({ ...draft, iconIdentifier: e.target.value })}
        helperText="Choose the icon shown on the application card">
        <MenuItem value="">Default icon</MenuItem>
        {[...new Set([...applicationIconOptions, ...(draft.iconIdentifier ? [draft.iconIdentifier] : [])])].sort().map(identifier => {
          const Icon = applicationIcons[identifier];
          return <MenuItem key={identifier} value={identifier}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              {Icon && <Icon fontSize="small" />}
              <span>{identifier.replaceAll("_", " ")}</span>
            </Stack>
          </MenuItem>;
        })}
      </TextField>
      {target !== "new" && canManageAccess && <><TextField label="Internal route" value={draft.internalRoute ?? ""} onChange={e => setDraft({ ...draft, internalRoute: e.target.value || null, externalUrl: e.target.value ? null : draft.externalUrl })} /><TextField label="External URL" value={draft.externalUrl ?? ""} onChange={e => setDraft({ ...draft, externalUrl: e.target.value || null, internalRoute: e.target.value ? null : draft.internalRoute })} /><TextField select label="Availability" value={draft.availability} onChange={e => setDraft({ ...draft, availability: e.target.value as Draft["availability"] })}>{["ACTIVE", "UPCOMING", "MAINTENANCE", "DISABLED"].map(value => <MenuItem value={value} key={value}>{value}</MenuItem>)}</TextField><TextField select label="Required permissions" value={draft.requiredPermissions} onChange={e => setDraft({ ...draft, requiredPermissions: typeof e.target.value === "string" ? e.target.value.split(",") : e.target.value })} slotProps={{ select: { multiple: true } }}>{(permissions.data ?? []).filter(p => p.active).map(p => <MenuItem value={p.code} key={p.code}>{p.name}</MenuItem>)}</TextField><FormControlLabel control={<Switch checked={draft.active} onChange={e => setDraft({ ...draft, active: e.target.checked })} />} label="Enabled" /><FormControlLabel control={<Switch checked={draft.showUpcomingToAll} onChange={e => setDraft({ ...draft, showUpcomingToAll: e.target.checked })} />} label="Show upcoming application to everyone" /></>}
      <TextField label="Display order" type="number" value={draft.displayOrder} onChange={e => setDraft({ ...draft, displayOrder: Number(e.target.value) })} />
    </Stack></DialogContent><DialogActions><Button onClick={() => setTarget(null)} disabled={mutation.isPending}>Cancel</Button><Button variant="contained" disabled={mutation.isPending} onClick={() => { setError(""); mutation.mutate(undefined, { onError: e => setError(getErrorMessage(e)) }); }}>Save</Button></DialogActions></Dialog>
    {success && <Alert severity="success" onClose={() => setSuccess("")}>{success}</Alert>}
  </Stack>;
}
