import { useState } from "react";
import {
    Alert,
    Button,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    Typography,
} from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { apiClient } from "../../../services/apiClient";
import type { ApiResponse } from "../../../types/api.types";
import { getErrorMessage } from "../../../utils/errorUtils";
import { useAccess } from "../../auth/hooks/useAccess";

interface AttendancePreviewRow {
    reportRow: number;
    name: string;
    employeeId: number | null;
    date: string | null;
    checkInTime: string | null;
    checkOutTime: string | null;
    issue: string | null;
}

interface AttendancePreview {
    totalRows: number;
    readyRows: number;
    reviewRows: number;
    page: number;
    pageSize: number;
    rows: AttendancePreviewRow[];
}

export default function AttendanceVerificationPage() {
    const access = useAccess();
    const canImport =
        access.data?.permissions.includes("ATTENDANCE_VERIFICATION_UPDATE") ?? false;

    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<AttendancePreview | null>(null);

    const previewImport = useMutation({
        mutationFn: async ({ file, page }: { file: File; page: number }) => {
            const form = new FormData();
            form.append("file", file);

            const response = await apiClient.post<ApiResponse<AttendancePreview>>(
                "/attendance/import/preview",
                form,
                { params: { page } },
            );

            return response.data.data;
        },
        onSuccess: setPreview,
    });
    const confirmImport = useMutation({
        mutationFn: async (file: File) => {
            const form = new FormData();
            form.append("file", file);

            const response = await apiClient.post<
                ApiResponse<{ saved: number; alreadyRecorded: number; skipped: number }>
            >("/attendance/import/confirm", form, { timeout: 120_000 });

            return response.data.data;
        },
    });
    function loadPage(page: number) {
        if (file && canImport && !previewImport.isPending) {
            previewImport.mutate({ file, page });
        }
    }

    return (
        <Stack spacing={2}>
            <Button component={Link} to="/verifications" sx={{ alignSelf: "flex-start" }}>
                Back to Verifications
            </Button>

            <Typography variant="h4" sx={{ fontWeight: 700 }}>
                Attendance Verification
            </Typography>

            {canImport && (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <Button
                        component="label"
                        variant="outlined"
                        disabled={previewImport.isPending}
                    >
                        {file?.name ?? "Choose attendance report"}
                        <input
                            hidden
                            type="file"
                            accept=".xls"
                            disabled={previewImport.isPending}
                            onChange={(event) => {
                                setFile(event.target.files?.[0] ?? null);
                                setPreview(null);
                                previewImport.reset();
                                event.target.value = "";
                            }}
                        />
                    </Button>

                    <Button
                        variant="contained"
                        disabled={!file || previewImport.isPending}
                        onClick={() => loadPage(0)}
                    >
                        {previewImport.isPending ? "Reading report…" : "Preview Report"}
                    </Button>
                </Stack>
            )}

            {access.isSuccess && !canImport && (
                <Alert severity="info">
                    Attendance update permission is required to upload a report.
                </Alert>
            )}

            {previewImport.isError && (
                <Alert severity="error">{getErrorMessage(previewImport.error)}</Alert>
            )}
            {preview && canImport && (
                <Button
                    variant="contained"
                    sx={{ alignSelf: "flex-start" }}
                    disabled={
                        !file || preview.readyRows === 0 ||
                        previewImport.isPending || confirmImport.isPending
                    }
                    onClick={() => {
                        if (file && window.confirm("Save matched attendance rows from this report?")) {
                            confirmImport.mutate(file);
                        }
                    }}
                >
                    {confirmImport.isPending ? "Saving…" : "Confirm Import"}
                </Button>
            )}

            {confirmImport.data && (
                <Alert severity="success">
                    Saved {confirmImport.data.saved} · Already recorded{" "}
                    {confirmImport.data.alreadyRecorded} · Skipped {confirmImport.data.skipped}
                </Alert>
            )}

            {confirmImport.isError && (
                <Alert severity="error">{getErrorMessage(confirmImport.error)}</Alert>
            )}
            {preview && canImport && (
                <>
                    <Alert severity={preview.reviewRows ? "warning" : "info"}>
                        {preview.totalRows} rows read · {preview.readyRows} ready ·{" "}
                        {preview.reviewRows} need review. Preview only.
                    </Alert>

                    <TableContainer component={Paper} variant="outlined">
                        <Table size="small" aria-label="Attendance import preview">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Name</TableCell>
                                    <TableCell>Date</TableCell>
                                    <TableCell>Check In</TableCell>
                                    <TableCell>Check Out</TableCell>
                                    <TableCell>Result</TableCell>
                                </TableRow>
                            </TableHead>

                            <TableBody>
                                {preview.rows.map((row) => (
                                    <TableRow key={row.reportRow}>
                                        <TableCell>{row.name || "—"}</TableCell>
                                        <TableCell>{row.date ?? "—"}</TableCell>
                                        <TableCell>{row.checkInTime ?? "—"}</TableCell>
                                        <TableCell>{row.checkOutTime ?? "—"}</TableCell>
                                        <TableCell>
                                            {row.issue
                                                ? `Row ${row.reportRow}: ${row.issue}`
                                                : !row.checkInTime && !row.checkOutTime
                                                    ? "No punches recorded"
                                                    : !row.checkInTime || !row.checkOutTime
                                                        ? "One punch missing"
                                                        : "Ready"}
                                        </TableCell>
                                    </TableRow>
                                ))}

                                {preview.rows.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5}>No rows on this page.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>

                        <TablePagination
                            component="div"
                            count={preview.totalRows}
                            page={preview.page}
                            rowsPerPage={preview.pageSize}
                            rowsPerPageOptions={[preview.pageSize]}
                            disabled={previewImport.isPending}
                            onPageChange={(_, page) => loadPage(page)}
                        />
                    </TableContainer>
                </>
            )}
        </Stack>
    );
}