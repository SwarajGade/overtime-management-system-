import { useState } from "react";
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Typography } from "@mui/material";
import { useManagedCriteria } from "../hooks/usePerformanceCriteria";
import { useCriteriaMutations } from "../hooks/usePerformanceMutations";
import { usePerformanceAccess } from "../hooks/usePerformanceAccess";
import type { CreateCriterionRequest, ManagedCriterion } from "../types/performanceCriteria.types";
import { performanceError, validDecimal } from "../utils/performanceUtils";
import PerformanceQueryState from "../components/common/PerformanceQueryState";

function CriterionEditor({ item, close }: { item: ManagedCriterion | null; close: () => void }) {
  const [draft, setDraft] = useState<CreateCriterionRequest>(() => item ? {
    code: item.code, name: item.name, unit: item.unit, description: item.description, defaultNorm: item.defaultNorm,
    maximumMarks: item.maximumMarks, displayOrder: item.displayOrder, active: item.active,
  } : { code: "", name: "", description: "", unit: "", defaultNorm: null, maximumMarks: NaN, displayOrder: 100, active: true });
  const mutations = useCriteriaMutations();
  const mutation = item ? mutations.update : mutations.create;
  const busy = mutation.isPending;
  const labelsLocked = item?.usedInEvaluations ?? false;
  const valid = (!!item || /^[A-Z0-9][A-Z0-9_-]{0,99}$/.test(draft.code.trim().toUpperCase())) && !!draft.name.trim()
    && draft.name.length <= 150 && (draft.description?.length ?? 0) <= 500 && (draft.unit?.length ?? 0) <= 50
    && validDecimal(draft.maximumMarks) && draft.maximumMarks > 0 && (draft.defaultNorm == null || validDecimal(draft.defaultNorm))
    && Number.isInteger(draft.displayOrder) && draft.displayOrder >= 0 && draft.displayOrder <= 1000000;
  const save = () => {
    if (!valid || busy) return;
    if (item) {
      const { name, description, unit, defaultNorm, maximumMarks, displayOrder } = draft;
      mutations.update.mutate({ id: item.id, data: { expectedRevision: item.revision, name, description, unit, defaultNorm, maximumMarks, displayOrder } }, { onSuccess: close });
    } else mutations.create.mutate(draft, { onSuccess: close });
  };
  return <Dialog open fullWidth maxWidth="md" onClose={() => { if (!busy) close(); }}>
    <DialogTitle>{item ? "Edit criterion" : "Add performance criterion"}</DialogTitle>
    <DialogContent dividers sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {labelsLocked && <Alert severity="info">This criterion has been used in an evaluation. Its code, name, unit and description are protected. Changes to norm and maximum marks affect future evaluations only.</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,minmax(0,1fr))" }, gap: 2 }}>
        <TextField label="Code" size="small" required disabled={busy || !!item} value={draft.code} onChange={e => setDraft(d => ({ ...d, code: e.target.value.toUpperCase() }))} />
        <TextField label="Name" size="small" required disabled={busy || labelsLocked} value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} />
        <TextField label="Unit" size="small" disabled={busy || labelsLocked} value={draft.unit ?? ""} onChange={e => setDraft(d => ({ ...d, unit: e.target.value }))} />
        <TextField label="Default norm" size="small" type="number" disabled={busy} value={draft.defaultNorm ?? ""} onChange={e => setDraft(d => ({ ...d, defaultNorm: e.target.value === "" ? null : Number(e.target.value) }))} />
        <TextField label="Maximum marks" size="small" type="number" required disabled={busy} value={Number.isFinite(draft.maximumMarks) ? draft.maximumMarks : ""} onChange={e => setDraft(d => ({ ...d, maximumMarks: e.target.value === "" ? NaN : Number(e.target.value) }))} />
        <TextField label="Display order" size="small" type="number" disabled={busy} value={Number.isFinite(draft.displayOrder) ? draft.displayOrder : ""} onChange={e => setDraft(d => ({ ...d, displayOrder: e.target.value === "" ? NaN : Number(e.target.value) }))} />
      </Box>
      <TextField label="Description" multiline minRows={2} disabled={busy || labelsLocked} value={draft.description ?? ""} onChange={e => setDraft(d => ({ ...d, description: e.target.value }))} />
      {!item && <FormControlLabel label="Active for new evaluations" control={<Checkbox disabled={busy} checked={draft.active} onChange={e => setDraft(d => ({ ...d, active: e.target.checked }))} />} />}
      {mutation.isError && <Alert severity="error">{performanceError(mutation.error)}</Alert>}
    </DialogContent>
    <DialogActions><Button disabled={busy} onClick={close}>Cancel</Button><Button variant="contained" disabled={!valid || busy} onClick={save}>{busy ? "Saving…" : "Save"}</Button></DialogActions>
  </Dialog>;
}

export default function PerformanceCriteriaPage() {
  const access = usePerformanceAccess();
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(25);
  const [editor, setEditor] = useState<ManagedCriterion | "new" | null>(null);
  const [confirm, setConfirm] = useState<ManagedCriterion | null>(null);
  const query = useManagedCriteria(search, active === "" ? null : active === "true", page, size);
  const { status } = useCriteriaMutations();
  const data = query.isError ? undefined : query.data;
  if (!access.criteria) return <Alert severity="warning">Criteria management permission is required.</Alert>;
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
    <Box sx={{ display: "flex", gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
      <TextField label="Search criteria" size="small" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
      <TextField select label="Status" size="small" value={active} onChange={e => { setActive(e.target.value); setPage(0); }} sx={{ minWidth: 140 }}>
        <MenuItem value="">All</MenuItem><MenuItem value="true">Active</MenuItem><MenuItem value="false">Inactive</MenuItem>
      </TextField><Box sx={{ flexGrow: 1 }} /><Button variant="contained" onClick={() => setEditor("new")}>Add criterion</Button>
    </Box>
    <PerformanceQueryState loading={query.isPending} error={query.error} retry={() => void query.refetch()} />
    {data && <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>Performance Criteria ({data.totalElements})</Typography>
      <TableContainer><Table size="small" sx={{ minWidth: 880 }}><TableHead><TableRow>
        {["Code", "Name", "Norm", "Maximum marks", "Order", "Status", "Action"].map(x => <TableCell key={x}>{x}</TableCell>)}
      </TableRow></TableHead><TableBody>{data.content.map(item => <TableRow key={item.id}>
        <TableCell>{item.code}</TableCell><TableCell>{item.name}</TableCell><TableCell>{item.defaultNorm ?? "—"} {item.unit}</TableCell>
        <TableCell>{item.maximumMarks}</TableCell><TableCell>{item.displayOrder}</TableCell><TableCell>{item.active ? "Active" : "Inactive"}</TableCell>
        <TableCell><Button size="small" onClick={() => setEditor(item)}>Edit</Button><Button size="small" color={item.active ? "warning" : "primary"} onClick={() => { status.reset(); setConfirm(item); }}>{item.active ? "Deactivate" : "Activate"}</Button></TableCell>
      </TableRow>)}{!data.content.length && <TableRow><TableCell colSpan={7}>No criteria match these filters.</TableCell></TableRow>}</TableBody></Table></TableContainer>
      <TablePagination component="div" count={data.totalElements} page={page} rowsPerPage={size} rowsPerPageOptions={[10,25,50,100]} onPageChange={(_, next) => setPage(next)} onRowsPerPageChange={e => { setSize(Number(e.target.value)); setPage(0); }} />
    </Paper>}
    {editor && <CriterionEditor key={editor === "new" ? "new" : editor.id} item={editor === "new" ? null : editor} close={() => { setEditor(null); setPage(0); }} />}
    {confirm && <Dialog open onClose={() => { if (!status.isPending) setConfirm(null); }}>
      <DialogTitle>{confirm.active ? "Deactivate" : "Activate"} {confirm.name}?</DialogTitle>
      <DialogContent dividers><Typography>Existing evaluations and saved scores will not be changed.</Typography>{status.isError && <Alert severity="error">{performanceError(status.error)}</Alert>}</DialogContent>
      <DialogActions><Button disabled={status.isPending} onClick={() => setConfirm(null)}>Cancel</Button>
        <Button variant="contained" disabled={status.isPending} onClick={() => status.mutate({ id: confirm.id, data: { expectedRevision: confirm.revision, active: !confirm.active } }, { onSuccess: () => { setConfirm(null); setPage(0); } })}>Confirm</Button>
      </DialogActions>
    </Dialog>}
  </Box>;
}
