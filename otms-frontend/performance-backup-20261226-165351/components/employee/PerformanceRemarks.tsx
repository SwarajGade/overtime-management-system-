import { Paper, TextField, Typography } from "@mui/material";
export default function PerformanceRemarks({ value, editable, onChange }: { value: string; editable: boolean; onChange: (value: string) => void }) {
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1.5 }}>Remarks</Typography>
    {editable ? <TextField fullWidth multiline minRows={2} label="Evaluation remarks" value={value} onChange={(event) => onChange(event.target.value)} /> : <Typography>{value || "No remarks."}</Typography>}
  </Paper>;
}
