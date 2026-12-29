import { Alert, Autocomplete, Box, Button, Chip, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import PageHeader from "../../../../components/common/PageHeader";
import { getErrorMessage } from "../../../../utils/errorUtils";
import { useCells } from "../../hooks/useCells";
import { useProductivityWorkTypes } from "../../hooks/useProductivityWorkTypes";
import { getProductivityRanking } from "../api/productivityRankingApi";
import type { ProductionRankRow } from "../types/productivityRanking.types";

function todayIso() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

const ROW_HEIGHT = 64;
function RankingBars({ rows }: { rows: ProductionRankRow[] }) {
  const max = Math.max(1, ...rows.map(row => row.quantity));
  return (
    <Box sx={{ position: "relative", height: rows.length * ROW_HEIGHT, minWidth: 500 }}>
      {rows.map((row, i) => (
        <Box key={row.mainKarigerId} sx={{
          position: "absolute", left: 0, right: 0, top: 0,
          transform: `translateY(${i * ROW_HEIGHT}px)`,
          transition: "transform 650ms cubic-bezier(.2,.8,.2,1)",
          "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          height: ROW_HEIGHT, py: 0.5,
        }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Chip label={row.rank} size="small" color={i === 0 ? "warning" : "default"} sx={{ width: 44, fontWeight: 700 }} />
            <Typography title={row.fullName} noWrap sx={{ minWidth: 0, flex: "0 0 220px", fontWeight: 500 }}>
              {row.fullName}
            </Typography>
            <Box sx={{ flex: 1, minWidth: 75, height: 30, backgroundColor: "action.hover", borderRadius: 1, overflow: "hidden" }}
              role="img" aria-label={`${row.fullName}: ${row.quantity} production quantity`}>
              <Box sx={{
                width: `${row.quantity / max * 100}%`, height: "100%",
                backgroundColor: i === 0 ? "success.main" : "primary.main",
                transition: "width 650ms, background-color 400ms",
                "@media (prefers-reduced-motion: reduce)": { transition: "none" }, borderRadius: 1,
              }} />
            </Box>
            <Typography sx={{ minWidth: 100, textAlign: "right", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
              {row.quantity.toLocaleString("en-IN", { maximumFractionDigits: 3 })}
            </Typography>
          </Stack>
        </Box>
      ))}
    </Box>
  );
}

export default function ProductivityRankingsPage() {
  const today = todayIso();
  const cells = useCells();
  const types = useProductivityWorkTypes();
  const [cellId, setCellId] = useState<number | null>(null);
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [selectedType, setSelectedType] = useState<string>("");
  const selectedCell = (cells.data ?? []).find(c => c.id === cellId) ?? null;
  const availableTypes = types.data ?? [];
  const firstType = availableTypes.find(t => t.active) ?? availableTypes[0];
  const type = selectedType || (firstType ? String(firstType.id) : "");
  const validType = type === "combined" || availableTypes.some(t => String(t.id) === type);
  const validDates = Boolean(fromDate && toDate) && fromDate <= toDate && toDate <= today &&
    (Date.parse(toDate) - Date.parse(fromDate)) / 86_400_000 <= 30;
  const query = useQuery({
    queryKey: ["daily-productivity", "rankings", selectedCell?.id, fromDate, toDate, type],
    enabled: Boolean(selectedCell && validType && validDates),
    queryFn: ({ signal }) => {
      if (!selectedCell) throw new Error("Select a cell.");
      return getProductivityRanking(selectedCell.id, fromDate, toDate, type === "combined" ? null : Number(type), signal);
    },
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });
  const rows = query.data?.rows ?? [];
  return (
    <Stack spacing={3}>
      <PageHeader title="Live Productivity Rankings" />
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <Stack spacing={2}>
          {cells.isError && <Alert severity="error" action={<Button onClick={() => void cells.refetch()}>Retry</Button>}>{getErrorMessage(cells.error)}</Alert>}
          {types.isError && <Alert severity="error" action={<Button onClick={() => void types.refetch()}>Retry</Button>}>{getErrorMessage(types.error)}</Alert>}
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <Autocomplete options={cells.data ?? []} value={selectedCell} loading={cells.isPending}
              getOptionLabel={option => option.name} isOptionEqualToValue={(a,b) => a.id === b.id}
              onChange={(_,value) => setCellId(value?.id ?? null)}
              sx={{ width: { xs: "100%", md: 240 } }}
              renderInput={params => <TextField {...params} label="Select Cell" />} />
            <TextField label="From Date" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: toDate || today } }} />
            <TextField label="To Date" type="date" value={toDate} onChange={e => setToDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: fromDate, max: today } }} />
            <TextField select label="Work Type" value={validType ? type : ""} onChange={e => setSelectedType(e.target.value)}
              sx={{ minWidth: 200 }} disabled={types.isPending || types.isError}>
              {availableTypes.map(t => <MenuItem key={t.id} value={String(t.id)}>{t.name}{t.active ? "" : " (inactive)"}</MenuItem>)}
              <MenuItem value="combined">Combined quantities</MenuItem>
            </TextField>
          </Stack>
          {!validDates && <Alert severity="warning">Choose a valid date range up to 31 days, ending today or earlier.</Alert>}
          {/* {type === "combined" && <Alert severity="warning">Combined quantities are meaningful only when work types have comparable units. This is not an efficiency score.</Alert>} */}
          {!types.isPending && !types.isError && !availableTypes.length && <Alert severity="info">Configure work types first.</Alert>}
        </Stack>
      </Paper>
      {selectedCell && validDates && validType && (
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={2} sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
              <Typography variant="h6">Cell {selectedCell.name} — {query.data?.workName ?? "Production"}</Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Chip size="small" variant="outlined" label={query.isFetching ? "Refreshing…" : "Refresh every 15 seconds"} color="primary" />
                <Button size="small" disabled={query.isFetching} onClick={() => void query.refetch()}>Refresh</Button>
              </Stack>
            </Stack>
            {query.isError && <Alert severity="error">{getErrorMessage(query.error)}{query.data ? " Showing last successful result." : ""}</Alert>}
            {query.isPending ? <Typography>Loading rankings…</Typography> :
              rows.length ? <Box sx={{ overflowX: "auto" }}><RankingBars rows={rows} /></Box> :
              !query.isError && <Typography color="text.secondary">No production imported for this selection.</Typography>}
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
