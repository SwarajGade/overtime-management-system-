import { useState } from "react";
import {
  Alert, Autocomplete, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TextField, Typography,
} from "@mui/material";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "../../../../utils/errorUtils";
import { useCells } from "../../hooks/useCells";
import { useProductivityWorkTypes } from "../../hooks/useProductivityWorkTypes";
import { dailyProductivityApi } from "../../api/dailyProductivityApi";
import { prepareManualWorkbook } from "../api/manualProductionApi";
import type { ManualProductionRequest } from "../types/manualProduction.types";

interface Props {
  onClose: () => void;
  onWorkbookReady: (file: File) => void;
}

function todayIso(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export default function ManualProductionDialog({ onClose, onWorkbookReady }: Props) {
  const today = todayIso();
  const [date, setDate] = useState(today);
  const [cellId, setCellId] = useState<number | null>(null);
  const [amounts, setAmounts] = useState<Record<string, Record<string,string>>>({});
  const [error, setError] = useState("");
  const cells = useCells();
  const types = useProductivityWorkTypes(true);
  const selectedCell = (cells.data ?? []).find(c => c.id === cellId) ?? null;
  const workers = useQuery({
    queryKey: ["daily-productivity","manual-main-karigers",selectedCell?.id],
    enabled: selectedCell !== null,
    queryFn: ({ signal }) => {
      if (!selectedCell) throw new Error("Select a cell");
      return dailyProductivityApi.getMainKarigers(selectedCell.id, signal);
    },
  });
  const activeTypes = (types.data ?? []).filter(t => t.active);
  const activeWorkers = (workers.data ?? []).filter(w => w.active && w.mainKariger);
  const mutation = useMutation({
    mutationFn: prepareManualWorkbook,
    onSuccess: onWorkbookReady,
    onError: async (e) => {
      // Axios receives binary error bodies on this endpoint.
      const data = (e as { response?: { data?: unknown } })?.response?.data;
      if (data instanceof Blob) {
        try {
          const detail: { message?: string } = JSON.parse(await data.text());
          if (detail.message) { setError(detail.message); return; }
        } catch { /* fallback */ }
      }
      setError(getErrorMessage(e));
    },
  });
  const busy = mutation.isPending;

  const change = (employeeId:number, workTypeId:number, value:string) => {
    setAmounts(prev => ({ ...prev, [employeeId]: { ...prev[employeeId], [workTypeId]: value } }));
    setError("");
  };

  function prepare() {
    setError("");
    if (!selectedCell || !date || date>today) {
      setError("Select an active cell and a valid date."); return;
    }
    const rows: ManualProductionRequest["rows"] = [];
    for (const worker of activeWorkers) {
      const quantities: Record<string,string> = {};
      for (const type of activeTypes) {
        const raw = (amounts[worker.id]?.[type.id] ?? "").trim();
        if (!raw) continue;
        if (!/^\d{1,12}(\.\d{1,3})?$/.test(raw)) {
          setError(`${worker.fullName} / ${type.name}: enter a nonnegative number with up to 3 decimals.`);
          return;
        }
        if (Number(raw)>0) quantities[String(type.id)] = raw;
      }
      if (Object.keys(quantities).length) rows.push({mainKarigerId: worker.id, quantities});
    }
    if (!rows.length) { setError("Enter at least one positive production quantity."); return; }
    if (rows.length>500) { setError("Maximum 500 Main Karigers per manual batch."); return; }
    mutation.mutate({departmentId:selectedCell.id, productionDate:date, rows});
  }

  const hasInput = Object.values(amounts).some(row => Object.values(row).some(value => value.trim() !== ""));

  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="lg">
      <DialogTitle>Manual Production Entry</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Alert severity="info">Enter only newly completed work. Blank and zero quantities will be ignored. Nothing is saved until you confirm the preview.</Alert>
          {error && <Alert severity="error">{error}</Alert>}
          {(cells.isError || types.isError || workers.isError) && <Alert severity="error">
            {getErrorMessage(cells.error ?? types.error ?? workers.error)}
            <Button size="small" color="inherit" onClick={() => {
              if (cells.isError) void cells.refetch();
              if (types.isError) void types.refetch();
              if (workers.isError && selectedCell) void workers.refetch();
            }}>Retry</Button>
          </Alert>}
          <Stack direction={{xs:"column",sm:"row"}} spacing={2}>
            <Autocomplete options={cells.data ?? []} value={selectedCell} loading={cells.isPending}
              disabled={busy} getOptionLabel={c=>c.name} isOptionEqualToValue={(a,b)=>a.id===b.id}
              onChange={(_,value)=>{
                if (hasInput && !window.confirm("Changing the cell discards the unsaved quantities. Continue?")) return;
                setCellId(value?.id ?? null); setAmounts({}); setError("");
              }}
              sx={{minWidth:{sm:240}}} renderInput={params=><TextField {...params} label="Select Cell" />} />
            <TextField label="Production Date" type="date" value={date} disabled={busy}
              onChange={e=>setDate(e.target.value)} slotProps={{inputLabel:{shrink:true},htmlInput:{max:today}}}/>
          </Stack>
          {!types.isPending && !types.isError && !activeTypes.length && <Alert severity="warning">Configure active work names first.</Alert>}
          {selectedCell && workers.isPending && <Typography>Loading Main Karigers…</Typography>}
          {selectedCell && !workers.isPending && !workers.isError && !activeWorkers.length && <Typography>No active Main Karigers in this cell.</Typography>}
          {selectedCell && activeWorkers.length>0 && activeTypes.length>0 && (
            <TableContainer sx={{ maxHeight: 450 }}>
              <Table size="small" stickyHeader>
                <TableHead><TableRow>
                  <TableCell>Punch No.</TableCell><TableCell>Main Kariger</TableCell>
                  {activeTypes.map(t=><TableCell key={t.id} sx={{minWidth:115}}>{t.name}</TableCell>)}
                </TableRow></TableHead>
                <TableBody>{activeWorkers.map(w=><TableRow key={w.id}>
                  <TableCell>{w.employeeCode}</TableCell><TableCell>{w.fullName}</TableCell>
                  {activeTypes.map(t=><TableCell key={t.id}>
                    <TextField size="small" placeholder="0" value={amounts[w.id]?.[t.id] ?? ""}
                      disabled={busy} onChange={e=>change(w.id,t.id,e.target.value)}
                      slotProps={{htmlInput:{inputMode:"decimal","aria-label":`${w.fullName} ${t.name}`}}}
                      sx={{width:115}} />
                  </TableCell>)}
                </TableRow>)}</TableBody>
              </Table>
            </TableContainer>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={busy || !selectedCell || !date || !activeTypes.length ||
          workers.isPending || workers.isError || cells.isError || types.isError || !hasInput}
          onClick={prepare}>
          {busy ? "Preparing..." : "Preview Manual Production"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
