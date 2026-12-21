import { useMemo, useState } from "react";
import { Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Snackbar, Stack, TextField, Typography } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import PageHeader from "../../../components/common/PageHeader";
import { getErrorMessage } from "../../../utils/errorUtils";
import { usePermissions } from "../hooks/usePermissions";
import type { Permission } from "../types/permission.types";
import { useAccess } from "../../auth/hooks/useAccess";
import { SUPER_ADMIN_ROLE } from "../../../config/constants";

const EMPTY_PERMISSIONS: Permission[] = [];

export default function PermissionManagementPage() {
  const access = useAccess();
  const canUpdate = access.data?.permissions.includes("PERMISSION_UPDATE") ?? false;
  const canCreate = access.data?.roles.includes(SUPER_ADMIN_ROLE) ?? false;
  const { query, update, create, updateStatus } = usePermissions();
  const permissions = query.data ?? EMPTY_PERMISSIONS;
  const [search, setSearch] = useState("");
  const [module, setModule] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [selected, setSelected] = useState<Permission | null>(null);
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState("");
  const [moduleCode, setModuleCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const modules = useMemo(() => [...new Set(permissions.map(p => p.moduleCode))].sort(), [permissions]);
  const rows = useMemo(() => permissions.filter(p =>
    (p.code.toLowerCase().includes(search.toLowerCase()) || p.name.toLowerCase().includes(search.toLowerCase())) &&
    (module === "ALL" || p.moduleCode === module) &&
    (status === "ALL" || p.active === (status === "ACTIVE"))
  ), [permissions, search, module, status]);
  const open = (permission: Permission) => {
    setSelected(permission); setName(permission.name); setDescription(permission.description ?? ""); setError("");
  };
  const save = async () => {
    if (!selected && !creating) return;
    if (!name.trim()) { setError("Name is required."); return; }
    try {
      if (creating) {
        if (!/^[A-Z][A-Z0-9_]*$/.test(code) || !/^[A-Z][A-Z0-9_]*$/.test(moduleCode)) {
          setError("Code and module must use uppercase letters, numbers, and underscores, starting with a letter."); return;
        }
        await create.mutateAsync({ code, name: name.trim(), description: description.trim() || null, moduleCode });
        setCreating(false); setSuccess("Permission created. Assign it to a role in Role Management.");
      } else if (selected) {
        await update.mutateAsync({ id: selected.id, request: { name: name.trim(), description: description.trim() || null, version: selected.version } });
        setSelected(null); setSuccess("Permission updated successfully.");
      }
    } catch (e) { setError(getErrorMessage(e)); }
  };
  const columns: GridColDef<Permission>[] = [
    { field: "id", headerName: "ID", width: 75 },
    { field: "code", headerName: "Permission Code", minWidth: 180, flex: 1 },
    { field: "name", headerName: "Permission Name", minWidth: 180, flex: 1 },
    { field: "moduleCode", headerName: "Module", minWidth: 160, flex: 1 },
    { field: "description", headerName: "Description", minWidth: 200, flex: 1, renderCell: ({ value }) => value || "—" },
    { field: "systemPermission", headerName: "Permission Type", width: 150, renderCell: ({ row }) => row.systemPermission ? "System" : "Custom" },
    { field: "active", headerName: "Status", width: 110, renderCell: ({ row }) => <Chip size="small" label={row.active ? "Active" : "Inactive"} color={row.active ? "success" : "default"} /> },
    { field: "actions", headerName: "Actions", width: 210, sortable: false, renderCell: ({ row }) => <Stack direction="row" spacing={1}>
      {canUpdate && (canCreate || !row.systemPermission) && <Button size="small" onClick={() => open(row)}>Edit</Button>}
      {canUpdate && !row.systemPermission && (row.active || canCreate) && <Button size="small" color={row.active ? "warning" : "success"}
        disabled={updateStatus.isPending}
        onClick={() => { setError(""); updateStatus.mutate({ id: row.id, active: !row.active, version: row.version }, {
          onSuccess: () => setSuccess(`Permission ${row.active ? "deactivated" : "activated"}.`),
          onError: e => setError(getErrorMessage(e)),
        }); }}>
        {row.active ? "Deactivate" : "Activate"}
      </Button>}
    </Stack> },
  ];
  return <Stack spacing={3}>
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
      <Box><PageHeader title="Permission Management" /><Typography variant="body2" color="text.secondary">Create permissions, then assign them to roles in Role Management.</Typography></Box>
      {canCreate && <Button variant="contained" onClick={() => { setCreating(true); setSelected(null); setCode(""); setModuleCode(""); setName(""); setDescription(""); setError(""); }}>Add Permission</Button>}
    </Stack>
    <Alert severity="info">A new permission can control application access when selected in Application Management. Existing API actions must explicitly check its code before it controls those actions.</Alert>
    {error && !selected && !creating && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
    {query.isError && <Alert severity="error" action={<Button onClick={() => void query.refetch()}>Retry</Button>}>{getErrorMessage(query.error)}</Alert>}
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 2 }}>
      {[ ["Total Permissions", permissions.length], ["Active Permissions", permissions.filter(p => p.active).length], ["Permission Groups", modules.length] ].map(([label, value]) => <Paper key={label} variant="outlined" sx={{ p: 2 }}><Typography color="text.secondary" variant="body2">{label}</Typography><Typography variant="h5">{value}</Typography></Paper>)}
    </Box>
    <Paper variant="outlined" sx={{ p: 2, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "minmax(0, 1fr) 200px 160px 110px" }, gap: 2, alignItems: "center" }}>
      <TextField size="small" label="Search code or name" value={search} onChange={e => setSearch(e.target.value)} />
      <TextField size="small" select label="Module" value={module} onChange={e => setModule(e.target.value)}><MenuItem value="ALL">All Modules</MenuItem>{modules.map(m => <MenuItem key={m} value={m}>{m}</MenuItem>)}</TextField>
      <TextField size="small" select label="Status" value={status} onChange={e => setStatus(e.target.value)}><MenuItem value="ALL">All Statuses</MenuItem><MenuItem value="ACTIVE">Active</MenuItem><MenuItem value="INACTIVE">Inactive</MenuItem></TextField>
      <Button variant="outlined" onClick={() => { setSearch(""); setModule("ALL"); setStatus("ALL"); }}>Reset</Button>
    </Paper>
    <Box><Button onClick={() => void query.refetch()} disabled={query.isFetching}>Refresh</Button></Box>
    <Paper variant="outlined"><DataGrid rows={rows} columns={columns} loading={query.isPending} autoHeight disableRowSelectionOnClick pageSizeOptions={[10, 25, 50]} initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }} /></Paper>
    <Dialog open={!!selected || creating} onClose={() => { if (!update.isPending && !create.isPending) { setSelected(null); setCreating(false); } }} fullWidth maxWidth="sm"><DialogTitle>{creating ? "Add Permission" : "Edit Permission"}</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField label="Permission Code" value={creating ? code : selected?.code ?? ""} disabled={!creating} required onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "_"))} helperText={creating ? "Example: STOCK_VIEW" : undefined} />
      {creating && <Autocomplete freeSolo options={modules} value={moduleCode}
        onChange={(_, value) => setModuleCode((value ?? "").toUpperCase().replace(/[^A-Z0-9_]/g, "_"))}
        onInputChange={(_, value) => setModuleCode(value.toUpperCase().replace(/[^A-Z0-9_]/g, "_"))}
        renderInput={params => <TextField {...params} label="Module Code" required
          helperText="Select an existing module or enter a new code, such as STOCK_MANAGEMENT" />} />}
      <TextField label="Name" value={name} onChange={e => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 150 } }} required />
      <TextField label="Description" value={description} onChange={e => setDescription(e.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} multiline minRows={3} />
    </Stack></DialogContent><DialogActions><Button onClick={() => { setSelected(null); setCreating(false); }} disabled={update.isPending || create.isPending}>Cancel</Button><Button variant="contained" onClick={() => void save()} disabled={update.isPending || create.isPending}>Save</Button></DialogActions></Dialog>
    <Snackbar open={!!success} autoHideDuration={4000} onClose={() => setSuccess("")}><Alert severity="success" onClose={() => setSuccess("")}>{success}</Alert></Snackbar>
  </Stack>;
}
