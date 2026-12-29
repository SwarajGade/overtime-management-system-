import { useState } from "react";
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, Tooltip, Typography,
} from "@mui/material";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { demoReports } from "./employeePerformance.mock";
import EfficiencyChart from "./EfficiencyChart";
import {
  average, efficiencyStatus, metricColumns,
} from "./employeePerformance.types";
import type { EmployeePerformanceReport, NumericMetric, PerformancePeriod } from "./employeePerformance.types";

const numberFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const format = (value?: number) => value === undefined ? "—" : numberFormat.format(value);
let nextDemoId = 0;
const id = () => `demo-${Date.now()}-${++nextDemoId}`;
const statusColor = (value?: number) => efficiencyStatus(value);
const tableColumns: ReadonlyArray<{ key: NumericMetric | "grade"; label: string }> =
  metricColumns.flatMap((column) => column.key === "gradeNumber"
    ? [column, { key: "grade" as const, label: "Grade" }]
    : [column]);
const reportLabel = (record: EmployeePerformanceReport) =>
  [record.employeeName, record.punchNo, record.year].filter(Boolean).join(" · ") || "Untitled report";

function Efficiency({ value }: { value?: number }) {
  return value === undefined
    ? <Typography color="text.secondary" variant="body2">—</Typography>
    : <Chip size="small" label={`${format(value)}%`} color={statusColor(value)} sx={{ fontWeight: 600, minWidth: 65 }} />;
}

function MetricDialog({
  period, onClose, onSave,
}: { period: PerformancePeriod; onClose: () => void; onSave: (value: PerformancePeriod) => void }) {
  const [draft, setDraft] = useState<PerformancePeriod>(period);
  const [error, setError] = useState("");
  function changeNumber(key: NumericMetric, raw: string) {
    setDraft((old) => ({ ...old, [key]: raw === "" ? undefined : Number(raw) }));
    setError("");
  }
  function save() {
    const invalid = metricColumns.some(({ key }) => {
      const value = draft[key];
      return value !== undefined && (!Number.isFinite(value) || (key !== "cash" && value < 0));
    });
    if (invalid) {
      setError("Use valid non-negative numbers; cash alone may be negative.");
      return;
    }
    onSave(draft);
  }
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Edit performance period</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">All fields are optional.</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Period" size="small" value={draft.period ?? ""} onChange={(e) => setDraft({ ...draft, period: e.target.value || undefined })} />
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
            {metricColumns.map(({ key, label }) => (
              <TextField
                key={key} size="small" label={label} type="number"
                value={draft[key] ?? ""}
                onChange={(e) => changeNumber(key, e.target.value)}
                slotProps={{ htmlInput: { step: "any", min: key === "cash" ? undefined : 0 } }}
              />
            ))}
            <TextField size="small" label="Grade" value={draft.grade ?? ""} onChange={(e) => setDraft({ ...draft, grade: e.target.value || undefined })} />
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={save}>Save period</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function EmployeePerformanceDemoPage() {
  // Local React state only. A future API service can replace the demo source.
  const [reports, setReports] = useState<EmployeePerformanceReport[]>(demoReports);
  const [selected, setSelected] = useState(demoReports[0]?.id ?? "");
  const [yearFilter, setYearFilter] = useState("");
  const [editing, setEditing] = useState<PerformancePeriod | null>(null);
  const [deleting, setDeleting] = useState<PerformancePeriod | null>(null);
  const report = reports.find((item) => item.id === selected);
  const periods = report?.periods ?? [];
  const years = Array.from(new Set(reports.flatMap((item) => item.year ? [item.year] : []))).sort();

  function updateReport(update: Partial<EmployeePerformanceReport>) {
    setReports((old) => old.map((item) => item.id === selected ? { ...item, ...update } : item));
  }
  function addReport() {
    const next: EmployeePerformanceReport = { id: id(), periods: [] };
    setReports((old) => [...old, next]);
    setYearFilter("");
    setSelected(next.id);
  }
  function selectYear(year: string) {
    setYearFilter(year);
    if (year && report?.year !== year) setSelected(reports.find((r) => r.year === year)?.id ?? "");
  }
  function savePeriod(value: PerformancePeriod) {
    const exists = periods.some((item) => item.id === value.id);
    updateReport({ periods: exists ? periods.map((item) => item.id === value.id ? value : item) : [...periods, value] });
    setEditing(null);
  }
  const avgEfficiency = average(periods, "efficiency");
  const effCount = periods.filter((item) => item.efficiency !== undefined).length;
  const above = periods.filter((item) => item.efficiency !== undefined && item.efficiency >= 100).length;
  const below = periods.filter((item) => item.efficiency !== undefined && item.efficiency < 90).length;

  return (
    <Stack spacing={2.5} sx={{ width: "100%", minWidth: 0 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 650 }}>Employee Performance</Typography>
          <Typography variant="body2" color="text.secondary">Employee-wise efficiency and production history</Typography>
        </Box>
        <Button variant="outlined" startIcon={<AddOutlinedIcon />} onClick={addReport}>New report</Button>
      </Stack>
      <Alert severity="info">Demo data only. Edits are temporary and no API requests or database writes are made.</Alert>
      <Paper variant="outlined" sx={{ p: 2, minWidth: 0, maxWidth: "100%" }}>
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                sm: "minmax(0, 180px) minmax(0, 1fr)",
                md: "minmax(0, 200px) minmax(0, 1fr)",
              },
              gap: 1.5,
              width: "100%",
              minWidth: 0,
            }}
          >
            <TextField
              select
              fullWidth
              size="small"
              label="Year filter"
              value={yearFilter}
              onChange={(event) => selectYear(event.target.value)}
              slotProps={{
                inputLabel: { shrink: true },
                select: { displayEmpty: true },
              }}
              sx={{ minWidth: 0 }}
            >
              <MenuItem value="">All years</MenuItem>
              {years.map((year) => (
                <MenuItem key={year} value={year}>{year}</MenuItem>
              ))}
            </TextField>

            <TextField
              select
              fullWidth
              size="small"
              label="Employee report"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
              sx={{
                minWidth: 0,
                "& .MuiSelect-select": {
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                },
              }}
            >
              {reports
                .filter((item) => !yearFilter || item.year === yearFilter)
                .map((item) => (
                  <MenuItem key={item.id} value={item.id}>
                    {reportLabel(item)}
                  </MenuItem>
                ))}
            </TextField>
          </Box>

          {report && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: "repeat(2, minmax(0, 1fr))",
                  lg: "minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1.5fr) minmax(0, 1fr)",
                },
                gap: 1.5,
                minWidth: 0,
              }}
            >
              <TextField fullWidth size="small" label="Punch no." value={report.punchNo ?? ""} onChange={(e) => updateReport({ punchNo: e.target.value || undefined })} sx={{ minWidth: 0 }} />
              <TextField fullWidth size="small" label="Employee name" value={report.employeeName ?? ""} onChange={(e) => updateReport({ employeeName: e.target.value || undefined })} sx={{ minWidth: 0 }} />
              <TextField fullWidth size="small" label="Department" value={report.department ?? ""} onChange={(e) => updateReport({ department: e.target.value || undefined })} sx={{ minWidth: 0 }} />
              <TextField fullWidth size="small" label="Year" value={report.year ?? ""} onChange={(e) => { setYearFilter(""); updateReport({ year: e.target.value || undefined }); }} sx={{ minWidth: 0 }} />
            </Box>
          )}
        </Stack>
      </Paper>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" }, gap: 1.5 }}>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="body2" color="text.secondary">Average efficiency</Typography>
          <Typography variant="h4" sx={{ fontWeight: 650, color: avgEfficiency === undefined ? "text.secondary" : `${statusColor(avgEfficiency)}.main` }}>{avgEfficiency === undefined ? "—" : `${format(avgEfficiency)}%`}</Typography>
          <Typography variant="caption" color="text.secondary">{effCount} of {periods.length} periods reported</Typography>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="body2" color="text.secondary">Periods at target</Typography>
          <Typography variant="h4" sx={{ fontWeight: 650, color: "success.main" }}>{effCount ? above : "—"}</Typography>
          <Typography variant="caption" color="text.secondary">100% and above</Typography>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="body2" color="text.secondary">Below 90%</Typography>
          <Typography variant="h4" sx={{ fontWeight: 650, color: "error.main" }}>{effCount ? below : "—"}</Typography>
          <Typography variant="caption" color="text.secondary">Reported periods</Typography>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="body2" color="text.secondary">Average production</Typography>
          <Typography variant="h4" sx={{ fontWeight: 650 }}>{format(average(periods, "production"))}</Typography>
          <Typography variant="caption" color="text.secondary">Per reported period</Typography>
        </Paper>
      </Box>

      <EfficiencyChart periods={periods} />

      <Paper variant="outlined" sx={{ overflow: "hidden", minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ p: 2, justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Performance details</Typography>
          <Button disabled={!report} variant="contained" startIcon={<AddOutlinedIcon />} onClick={() => setEditing({ id: id() })}>Add period</Button>
        </Stack>
        <TableContainer sx={{ maxWidth: "100%", overflowX: "auto" }}>
          <Table size="small" aria-label="Employee performance details" sx={{ "& .MuiTableCell-root": { whiteSpace: "nowrap", fontSize: "0.875rem" } }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "action.hover", "& th": { fontWeight: 600 } }}>
                <TableCell>Period</TableCell>
                {tableColumns.map(({ key, label }) => <TableCell key={key} align={key === "grade" ? "left" : "right"}>{label}</TableCell>)}
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {periods.map((period, index) => (
                <TableRow key={period.id} hover>
                  <TableCell>{period.period || `Period ${index + 1}`}</TableCell>
                  {tableColumns.map(({ key }) => <TableCell key={key} align={key === "grade" ? "left" : "right"}>{key === "grade" ? period.grade || "—" : key === "efficiency" ? <Efficiency value={period.efficiency} /> : format(period[key])}</TableCell>)}
                  <TableCell align="right">
                    <Tooltip title="Edit period"><IconButton size="small" aria-label={`Edit period ${index + 1}`} onClick={() => setEditing(period)}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Delete period"><IconButton size="small" aria-label={`Delete period ${index + 1}`} onClick={() => setDeleting(period)}><DeleteOutlineIcon fontSize="small" /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {periods.length ? (
                <TableRow sx={{ bgcolor: "action.hover", "& td": { fontWeight: 600 } }}>
                  <TableCell>Average*</TableCell>
                  {tableColumns.map(({ key }) => <TableCell key={key} align={key === "grade" ? "left" : "right"}>{key === "gradeNumber" || key === "grade" ? "—" : key === "efficiency" ? <Efficiency value={avgEfficiency} /> : format(average(periods, key))}</TableCell>)}
                  <TableCell />
                </TableRow>
              ) : <TableRow><TableCell colSpan={tableColumns.length + 2} align="center">No performance periods yet. Add a period to begin.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="caption" color="text.secondary">* Arithmetic averages of entered values only. Blank fields are excluded; grades and efficiency are not calculated from production.</Typography>
        </Box>
      </Paper>

      {editing && <MetricDialog key={editing.id} period={editing} onClose={() => setEditing(null)} onSave={savePeriod} />}
      <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
        <DialogTitle>Delete period?</DialogTitle>
        <DialogContent><Typography>This removes the selected period from this demo report.</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleting(null)}>Cancel</Button>
          <Button color="error" onClick={() => { updateReport({ periods: periods.filter((period) => period.id !== deleting?.id) }); setDeleting(null); }}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
