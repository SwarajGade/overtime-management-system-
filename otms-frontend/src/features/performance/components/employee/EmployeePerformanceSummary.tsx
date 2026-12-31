
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

export interface EmployeePerformanceSummaryRecord {
  id: number;
  year: number;
  period: string;
  production: number | null;
  dayAverage: number | null;
  efficiency: number | null;
  costPerGram: number | null;
  cash: number | null;
  absenteeism: number | null;
}

interface EmployeePerformanceSummaryProps {
  data: EmployeePerformanceSummaryRecord[];
}

function formatValue(value: number | null): string {
  if (value === null || value === undefined) {
    return "-";
  }

  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
}

export default function EmployeePerformanceSummary({
  data,
}: EmployeePerformanceSummaryProps) {
  if (data.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ p: 2 }}>
        No performance records available.
      </Typography>
    );
  }

  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ borderRadius: 2, overflowX: "auto" }}
    >
      <Table
        size="small"
        sx={{
          minWidth: 1050,
          "& th": { fontWeight: 700 },
        }}
      >
        <TableHead>
          <TableRow sx={{ backgroundColor: "action.hover" }}>
            <TableCell>Reporting Period</TableCell>
            <TableCell align="right">Production (g)</TableCell>
            <TableCell align="right">Efficiency (%)</TableCell>
            <TableCell align="right">Day Average (g/day)</TableCell>
            <TableCell align="right">Cost Per Gram</TableCell>
            <TableCell align="right">Cash</TableCell>
            <TableCell align="right">Absenteeism</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {data.map((record) => (
            <TableRow key={record.id} hover>
              <TableCell sx={{ whiteSpace: "nowrap" }}>
                {record.period}
              </TableCell>

              <TableCell align="right">
                {formatValue(record.production)}
              </TableCell>

              <TableCell align="right">
                {formatValue(record.efficiency)}
              </TableCell>

              <TableCell align="right">
                {formatValue(record.dayAverage)}
              </TableCell>

              <TableCell align="right">
                {formatValue(record.costPerGram)}
              </TableCell>

              <TableCell align="right">
                {formatValue(record.cash)}
              </TableCell>

              <TableCell align="right">
                {formatValue(record.absenteeism)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
