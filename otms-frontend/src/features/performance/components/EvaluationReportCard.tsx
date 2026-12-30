import { Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import type { EvaluationReport } from "../api/employeeEvaluationApi";

const monthName = (month: number) => month >= 1 && month <= 12
  ? new Date(2000, month - 1).toLocaleString("en-IN", { month: "long" }) : "—";

export default function EvaluationReportCard({ report }: { report: EvaluationReport }) {
  const { summary, scores } = report;
  const fields = [
    ["NAME OF EMPLOYEE",summary.employeeName],
    ["EMPLOYEE PUNCH NO",summary.employeeCode],
    ["DESIGNATION",summary.designation || "—"],
    ["CELL",summary.cell || "—"],
    ["MONTH",`${monthName(summary.month)} ${summary.year}`],
    ["QUARTER",summary.quarter || "—"],
    ["RANK",summary.rank?.toString() || "—"],
  ];

  return <Paper elevation={0} sx={{
    maxWidth: 820, mx: "auto", border: "8px double #27778a", borderRadius: 2,
    overflow: "hidden", bgcolor: "#f8fcfb", color: "#193244",
    "@media print": { maxWidth: "none", boxShadow: "none", borderWidth: "5px", breakInside: "avoid" },
  }}>
    <Box sx={{ bgcolor: "#efe0d7", textAlign: "center", px: 3, py: 2.5, position: "relative" }}>
      <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 3, color: "#59463d" }}>
        SANGHI GLOBAL GROUP
      </Typography>
      <Typography variant="h4" sx={{ fontFamily: "Georgia, serif", fontWeight: 700, color: "#334257" }}>
        SANGHI
      </Typography>
      <Typography variant="caption" sx={{ display: "block", color: "#64748b" }}>Natural Connection Jewellery</Typography>
      <Box sx={{ position: "absolute", right: 20, top: 18, width: 64, height: 76,
        border: "2px solid #8b9ca6", bgcolor: "#d7e4ea", display: { xs: "none", sm: "grid" },
        placeItems: "center", fontWeight: 700, color: "#456175" }}
        aria-label="Employee photo not available">
        {summary.employeeName.split(/\s+/).filter(Boolean).slice(0,2).map(word => word[0]).join("").toUpperCase()}
      </Box>
      <Typography variant="h6" sx={{ mt: 1.5, fontFamily: "Georgia, serif", fontWeight: 700 }}>
        PERFORMANCE REPORT
      </Typography>
    </Box>
    <Box sx={{ bgcolor: "#d8eff0", p: { xs: 2, sm: 3 } }}>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,minmax(0,1fr))" }, gap: 0.5, mb: 2 }}>
        {fields.map(([label,value]) => <Box key={label} sx={{ display: "flex", gap: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 135 }}>{label}</Typography>
          <Typography variant="body2">: {value}</Typography>
        </Box>)}
      </Box>
      <TableContainer sx={{ bgcolor: "rgba(255,255,255,.55)", overflowX: "auto" }}>
        <Table size="small" sx={{ minWidth: 620, "& th, & td": { border: "1px solid #8db2bc", px: 1, py: 0.7 } }}>
          <TableHead><TableRow sx={{ bgcolor: "#c1dadd" }}>
            <TableCell>#</TableCell><TableCell sx={{ fontWeight: 700 }}>CRITERIA</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>NORMS</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>ACHIEVED</TableCell>
            <TableCell align="right" sx={{ fontWeight: 700 }}>MARKS</TableCell>
            <TableCell align="right" sx={{ fontWeight: 700 }}>SCORED</TableCell>
          </TableRow></TableHead>
          <TableBody>
            {scores.map((score,index) => <TableRow key={`${score.criterion}-${index}`}>
              <TableCell>{index+1}</TableCell><TableCell>{score.criterion}</TableCell>
              <TableCell>{score.norm || "—"}</TableCell><TableCell>{score.achieved || "—"}</TableCell>
              <TableCell align="right">{score.marks}</TableCell><TableCell align="right">{score.scored}</TableCell>
            </TableRow>)}
            <TableRow sx={{ bgcolor: "#c1dadd" }}>
              <TableCell colSpan={4} align="right" sx={{ fontWeight: 800 }}>TOTAL</TableCell>
              <TableCell align="right" sx={{ fontWeight: 800 }}>{summary.totalMarks}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 800 }}>{summary.totalScored}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
      <Box sx={{ border: "1px solid #8db2bc", minHeight: 72, mt: 2, p: 1.5, bgcolor: "rgba(255,255,255,.35)" }}>
        <Typography variant="caption" sx={{ fontWeight: 700 }}>REMARKS:</Typography>
        <Typography variant="body2">{summary.remarks || " "}</Typography>
      </Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 6, gap: 2 }}>
        <Typography variant="caption">PRODUCTION MANAGER</Typography>
        <Typography variant="caption">MANAGING DIRECTOR</Typography>
      </Box>
    </Box>
  </Paper>;
}
