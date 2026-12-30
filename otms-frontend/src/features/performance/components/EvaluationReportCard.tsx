
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import type { EvaluationReport } from "../api/employeeEvaluationApi";

const monthName = (month: number) =>
    month >= 1 && month <= 12
        ? new Date(2000, month - 1).toLocaleString("en-IN", {
            month: "long",
        })
        : "—";

export default function EvaluationReportCard({
    report,
}: {
    report: EvaluationReport;
}) {
    const { summary, scores } = report;

    const fields = [
        ["NAME OF EMPLOYEE", summary.employeeName],
        ["EMPLOYEE PUNCH NO", summary.employeeCode],
        ["DESIGNATION", summary.designation || "—"],
        ["CELL", summary.cell || "—"],
        ["MONTH", `${monthName(summary.month)} ${summary.year}`],
        ["QUARTER", summary.quarter || "—"],
        ["RANK", summary.rank?.toString() || "—"],
    ];

    return (
        <Paper
            elevation={0}
            sx={{
                width: "100%",
                maxWidth: 820,
                mx: "auto",
                border: "5px double #27778a",
                borderRadius: 1.5,
                overflow: "hidden",
                bgcolor: "#f8fcfb",
                color: "#193244",

                "@media print": {
                    maxWidth: "none",
                    boxShadow: "none",
                    borderWidth: "4px",
                    borderRadius: 0,
                    breakInside: "avoid",
                },
            }}
        >
            {/* Report Header */}
            <Box
                sx={{
                    bgcolor: "#efe0d7",
                    textAlign: "center",
                    px: 2,
                    py: 1.5,
                    position: "relative",
                }}
            >
                <Typography
                    variant="overline"
                    sx={{
                        fontWeight: 800,
                        letterSpacing: 2,
                        lineHeight: 1.5,
                        color: "#59463d",
                    }}
                >
                    SANGHI GLOBAL GROUP
                </Typography>

                <Typography
                    variant="h4"
                    sx={{
                        fontFamily: "Georgia, serif",
                        fontWeight: 700,
                        lineHeight: 1.2,
                        color: "#334257",
                    }}
                >
                    SANGHI
                </Typography>

                <Typography
                    variant="caption"
                    sx={{
                        display: "block",
                        color: "#64748b",
                    }}
                >
                    Natural Connection Jewellery
                </Typography>

                {/* Employee Initials Placeholder */}
                <Box
                    sx={{
                        position: "absolute",
                        right: 16,
                        top: 14,
                        width: 54,
                        height: 62,
                        border: "2px solid #8b9ca6",
                        bgcolor: "#d7e4ea",
                        display: { xs: "none", sm: "grid" },
                        placeItems: "center",
                        fontWeight: 700,
                        color: "#456175"
                    }}
                    aria-label="Employee photo not available"
                >
                    {summary.employeeName
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((word) => word[0])
                        .join("")
                        .toUpperCase()}
                </Box>

                <Typography
                    variant="h6"
                    sx={{
                        mt: 1,
                        fontFamily: "Georgia, serif",
                        fontWeight: 700,
                        color: "#334257",
                    }}
                >
                    PERFORMANCE REPORT
                </Typography>
            </Box>

            {/* Report Content */}
            <Box
                sx={{
                    bgcolor: "#d8eff0",
                    p: { xs: 1.5, sm: 2 },
                }}
            >
                {/* Employee Details */}
                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            sm: "repeat(2, minmax(0, 1fr))",
                        },
                        columnGap: 2,
                        rowGap: 0.6,
                        mb: 1.5,
                    }}
                >
                    {fields.map(([label, value]) => (
                        <Box
                            key={label}
                            sx={{
                                display: "flex",
                                alignItems: "baseline",
                                gap: 0.75,
                                minWidth: 0,
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 700,
                                    minWidth: 125,
                                    flexShrink: 0,
                                }}
                            >
                                {label}
                            </Typography>

                            <Typography
                                variant="body2"
                                sx={{
                                    overflowWrap: "anywhere",
                                }}
                            >
                                : {value}
                            </Typography>
                        </Box>
                    ))}
                </Box>

                {/* Performance Criteria Table */}
                <TableContainer
                    sx={{
                        bgcolor: "rgba(255,255,255,.55)",
                        overflowX: "auto",
                    }}
                >
                    <Table
                        size="small"
                        sx={{
                            minWidth: 620,
                            "& th, & td": {
                                border: "1px solid #8db2bc",
                                px: 0.9,
                                py: 0.6,
                            },
                            "& th": {
                                fontSize: "0.75rem",
                            },
                            "& td": {
                                fontSize: "0.8rem",
                            },
                        }}
                    >
                        <TableHead>
                            <TableRow sx={{ bgcolor: "#c1dadd" }}>
                                <TableCell sx={{ width: 35 }}>#</TableCell>

                                <TableCell sx={{ fontWeight: 700 }}>
                                    CRITERIA
                                </TableCell>

                                <TableCell sx={{ fontWeight: 700 }}>
                                    NORMS
                                </TableCell>

                                <TableCell sx={{ fontWeight: 700 }}>
                                    ACHIEVED
                                </TableCell>

                                <TableCell
                                    align="right"
                                    sx={{ fontWeight: 700 }}
                                >
                                    MARKS
                                </TableCell>

                                <TableCell
                                    align="right"
                                    sx={{ fontWeight: 700 }}
                                >
                                    SCORED
                                </TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            {scores.map((score, index) => (
                                <TableRow
                                    key={`${score.criterion}-${index}`}
                                    sx={{
                                        "&:nth-of-type(even)": {
                                            bgcolor: "rgba(255,255,255,.35)",
                                        },
                                    }}
                                >
                                    <TableCell>{index + 1}</TableCell>

                                    <TableCell>{score.criterion}</TableCell>

                                    <TableCell>{score.norm || "—"}</TableCell>

                                    <TableCell>
                                        {score.achieved || "—"}
                                    </TableCell>

                                    <TableCell align="right">
                                        {score.marks}
                                    </TableCell>

                                    <TableCell align="right">
                                        {score.scored}
                                    </TableCell>
                                </TableRow>
                            ))}

                            <TableRow sx={{ bgcolor: "#c1dadd" }}>
                                <TableCell
                                    colSpan={4}
                                    align="right"
                                    sx={{ fontWeight: 800 }}
                                >
                                    TOTAL
                                </TableCell>

                                <TableCell
                                    align="right"
                                    sx={{ fontWeight: 800 }}
                                >
                                    {summary.totalMarks}
                                </TableCell>

                                <TableCell
                                    align="right"
                                    sx={{ fontWeight: 800 }}
                                >
                                    {summary.totalScored}
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </TableContainer>

                {/* Remarks */}
                <Box
                    sx={{
                        border: "1px solid #8db2bc",
                        minHeight: 65,
                        mt: 1.5,
                        p: 1.25,
                        bgcolor: "rgba(255,255,255,.35)",
                    }}
                >
                    <Typography
                        variant="caption"
                        sx={{ fontWeight: 700 }}
                    >
                        REMARKS:
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{ whiteSpace: "pre-wrap" }}
                    >
                        {summary.remarks || " "}
                    </Typography>
                </Box>

                {/* Signatures */}
                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mt: 4,
                        mb: 1,
                        gap: 2,
                    }}
                >
                    <Typography
                        variant="caption"
                        sx={{ fontWeight: 600 }}
                    >
                        PRODUCTION MANAGER
                    </Typography>

                    <Typography
                        variant="caption"
                        sx={{ fontWeight: 600 }}
                    >
                        MANAGING DIRECTOR
                    </Typography>
                </Box>
            </Box>
        </Paper>
    );
}
