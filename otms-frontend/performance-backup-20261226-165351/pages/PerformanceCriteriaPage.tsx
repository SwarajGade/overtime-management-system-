import { useState } from "react";
import { Alert, Box, Button, Checkbox, FormControlLabel, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { usePerformanceCriteria } from "../hooks/usePerformanceCriteria";
import { usePerformanceMutations } from "../hooks/usePerformanceMutations";
import type { PerformanceCriterion } from "../types/performanceCriteria.types";
const blank: PerformanceCriterion = { id: 0, code: "", name: "", description: "", unit: "", defaultNorm: null, maximumMarks: 0, calculationType: null, active: true, displayOrder: 100 };
export default function PerformanceCriteriaPage() {
    const criteria = usePerformanceCriteria();
    const { saveCriterion } = usePerformanceMutations();
    const [draft, setDraft] = useState<PerformanceCriterion | null>(null);
    const [notice, setNotice] = useState("");
    return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Alert severity="info">Criteria editor preview only. Changes affect new demo drafts, not existing reports. Real management permissions and scoring rules will be implemented in the backend.</Alert>
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>Performance Criteria</Typography>
                <Button variant="outlined" onClick={() => { setDraft({ ...blank }); setNotice(""); }}>Add demo criterion</Button>
            </Box>
            <TableContainer><Table size="small" sx={{ minWidth: 720 }}><TableHead><TableRow>
                {["Code", "Criterion", "Norm", "Maximum marks", "Active", "Action"].map((label) => <TableCell key={label} sx={{ fontWeight: 600 }}>{label}</TableCell>)}
            </TableRow></TableHead><TableBody>{criteria.map((item) => <TableRow key={item.id}>
                <TableCell>{item.code}</TableCell><TableCell>{item.name}</TableCell><TableCell>{item.defaultNorm ?? "—"} {item.unit}</TableCell><TableCell>{item.maximumMarks}</TableCell>
                <TableCell>{item.active ? "Yes" : "No"}</TableCell><TableCell><Button size="small" onClick={() => { setDraft({ ...item }); setNotice(""); }}>Edit</Button></TableCell>
            </TableRow>)}</TableBody></Table></TableContainer>
        </Paper>
        {draft && <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>{draft.id ? "Edit demo criterion" : "New demo criterion"}</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3,minmax(0,1fr))" }, gap: 2 }}>
                <TextField size="small" label="Code" required value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })} />
                <TextField size="small" label="Name" required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                <TextField size="small" label="Unit" value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} />
                <TextField size="small" label="Default norm" type="number" value={draft.defaultNorm ?? ""} onChange={(e) => setDraft({ ...draft, defaultNorm: e.target.value === "" ? null : Number(e.target.value) })} />
                <TextField size="small" label="Maximum marks" type="number" value={draft.maximumMarks} onChange={(e) => setDraft({ ...draft, maximumMarks: Number(e.target.value) })} />
                <FormControlLabel label="Active" control={<Checkbox checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />} />
            </Box>
            <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
                <Button variant="contained" onClick={() => { if (saveCriterion(draft)) { setDraft(null); setNotice("Demo criterion saved in memory."); } else setNotice("Check the required fields, maximum marks and unique code."); }}>Save demo criterion</Button>
                <Button onClick={() => { setDraft(null); setNotice(""); }}>Cancel</Button>
            </Box>
        </Paper>}
        {notice && <Alert severity={notice.startsWith("Demo") ? "success" : "warning"}>{notice}</Alert>}
    </Box>;
}
