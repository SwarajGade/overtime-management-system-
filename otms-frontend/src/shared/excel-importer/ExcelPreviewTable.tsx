import {
  Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TablePagination, TableRow, Typography,
} from "@mui/material";
import type { ExcelPreviewResponse } from "./excelImporter.types";

interface Props {
  preview: ExcelPreviewResponse;
  loading: boolean;
  onPageChange: (page: number) => void;
}

export default function ExcelPreviewTable({ preview, loading, onPageChange }: Props) {
  return (
    <Paper variant="outlined" sx={{ overflow: "hidden" }}>
      <TableContainer sx={{ maxHeight: 440 }}>
        <Table size="small" stickyHeader aria-label="Excel data preview">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>#</TableCell>
              {preview.headers.map((header, index) => (
                <TableCell key={index} sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                  {header.trim() || `Column ${index + 1}`}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {preview.rows.map((row, rowIndex) => (
              <TableRow key={rowIndex} hover>
                <TableCell>{preview.page * preview.pageSize + rowIndex + 1}</TableCell>
                {preview.headers.map((_, columnIndex) => (
                  <TableCell key={columnIndex} sx={{ whiteSpace: "nowrap", maxWidth: 320 }}>
                    <Typography
                      variant="body2"
                      noWrap
                      title={row[columnIndex] ?? ""}
                    >
                      {row[columnIndex] || "—"}
                    </Typography>
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {preview.rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={preview.headers.length + 1} align="center">
                  No non-empty data rows found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={preview.totalRows}
        page={preview.page}
        rowsPerPage={preview.pageSize}
        rowsPerPageOptions={[preview.pageSize]}
        onPageChange={(_, page) => { if (!loading) onPageChange(page); }}
        slotProps={{ actions: { previousButton: { disabled: loading || preview.page === 0 },
          nextButton: { disabled: loading || (preview.page + 1) * preview.pageSize >= preview.totalRows } } }}
      />
    </Paper>
  );
}
