import { useEffect, useState } from "react";

import {
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

import { isAxiosError } from "axios";

import { useUpdateEmployeeAttendance } from "../hooks/useEmployeeAttendance";

import type {
    EmployeeAttendance,
} from "../types/attendanceTypes";

interface EditAttendanceDialogProps {
    open: boolean;
    attendance: EmployeeAttendance | null;
    onClose: () => void;
}

/**
 * Convert a time value into total seconds.
 */
function timeToSeconds(time: string): number {
    const [hours = 0, minutes = 0, seconds = 0] =
        time.split(":").map(Number);

    return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Convert input time to backend-compatible LocalTime.
 */
function normalizeTime(time: string): string | null {
    if (!time) {
        return null;
    }

    return time.length === 5 ? `${time}:00` : time;
}

/**
 * Calculate elapsed attendance duration.
 */
function calculateDuration(
    checkInTime: string,
    checkOutTime: string,
): string {
    if (!checkInTime || !checkOutTime) {
        return "—";
    }

    const seconds =
        timeToSeconds(checkOutTime) -
        timeToSeconds(checkInTime);

    if (seconds < 0) {
        return "Invalid timings";
    }

    const minutes = Math.floor(seconds / 60);

    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export default function EditAttendanceDialog({
    open,
    attendance,
    onClose,
}: EditAttendanceDialogProps) {
    const [checkInTime, setCheckInTime] = useState("");
    const [checkOutTime, setCheckOutTime] = useState("");
    const [error, setError] = useState("");

    const updateMutation = useUpdateEmployeeAttendance();

    // Load existing attendance timings.
    useEffect(() => {
        if (open && attendance) {
            setCheckInTime(
                attendance.checkInTime?.slice(0, 8) ?? "",
            );

            setCheckOutTime(
                attendance.checkOutTime?.slice(0, 8) ?? "",
            );

            setError("");
        }
    }, [open, attendance]);

    // Validate same-day attendance timings.
    const invalidTimings =
        Boolean(checkInTime && checkOutTime) &&
        timeToSeconds(checkOutTime) <
        timeToSeconds(checkInTime);

    // Check whether any punch has been modified.
    const hasChanges =
        normalizeTime(checkInTime) !==
        normalizeTime(
            attendance?.checkInTime?.slice(0, 8) ?? "",
        ) ||
        normalizeTime(checkOutTime) !==
        normalizeTime(
            attendance?.checkOutTime?.slice(0, 8) ?? "",
        );

    /**
     * Save updated attendance timings.
     */
    const handleSave = async () => {
        if (
            !attendance ||
            invalidTimings ||
            !hasChanges ||
            updateMutation.isPending
        ) {
            return;
        }

        setError("");

        try {
            await updateMutation.mutateAsync({
                id: attendance.id,
                request: {
                    checkInTime: normalizeTime(checkInTime),
                    checkOutTime: normalizeTime(checkOutTime),
                },
            });

            onClose();
        } catch (err: unknown) {
            if (isAxiosError<{ message?: string }>(err)) {
                setError(
                    err.response?.data?.message ??
                    "Failed to update attendance.",
                );
            } else {
                setError("An unexpected error occurred.");
            }
        }
    };

    /**
     * Prevent closing while saving.
     */
    const handleClose = () => {
        if (!updateMutation.isPending) {
            onClose();
        }
    };

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            fullWidth
            maxWidth="sm"
        >
            <DialogTitle>
                Edit Employee Attendance
            </DialogTitle>

            <Divider />

            <DialogContent>
                <Stack spacing={3} sx={{ pt: 1 }}>
                    {error && (
                        <Alert severity="error">{error}</Alert>
                    )}

                    {/* Read-only employee information */}
                    <TextField
                        label="Employee Name"
                        disabled
                        value={attendance?.employeeName ?? ""}
                        fullWidth
                        slotProps={{
                            input: { readOnly: true },
                        }}
                    />

                    <TextField
                        label="Department"
                        disabled
                        value={attendance?.departmentName ?? ""}
                        fullWidth
                        slotProps={{
                            input: { readOnly: true },
                        }}
                    />

                    <TextField
                        label="Attendance Date"
                        disabled
                        value={attendance?.attendanceDate ?? ""}
                        fullWidth
                        slotProps={{
                            input: { readOnly: true },
                        }}
                    />

                    <Divider />

                    {/* Editable attendance timings */}
                    <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={2}
                    >
                        <TextField
                            label="Check In Time"
                            type="time"
                            value={checkInTime}
                            disabled={updateMutation.isPending}
                            onChange={(event) => {
                                setCheckInTime(event.target.value);
                                setError("");
                            }}
                            fullWidth
                            slotProps={{
                                inputLabel: { shrink: true },
                                htmlInput: { step: 1 },
                            }}
                        />

                        <TextField
                            label="Check Out Time"
                            type="time"
                            value={checkOutTime}
                            disabled={updateMutation.isPending}
                            onChange={(event) => {
                                setCheckOutTime(event.target.value);
                                setError("");
                            }}
                            error={invalidTimings}
                            helperText={
                                invalidTimings
                                    ? "Cannot be earlier than check-in"
                                    : undefined
                            }
                            fullWidth
                            slotProps={{
                                inputLabel: { shrink: true },
                                htmlInput: { step: 1 },
                            }}
                        />
                    </Stack>

                    {/* Automatically calculated duration */}
                    <Stack
                        spacing={0.5}
                        sx={{
                            p: 2,
                            borderRadius: 2,
                            bgcolor: "action.hover",
                        }}
                    >
                        <Typography
                            variant="body2"
                            sx={{
                                color: "text.secondary",
                            }}
                        >
                            Total Elapsed Time
                        </Typography>

                        <Typography
                            variant="h5"
                            sx={{
                                fontWeight: 600,
                                color: invalidTimings
                                    ? "error.main"
                                    : "primary.main",
                            }}
                        >
                            {calculateDuration(
                                checkInTime,
                                checkOutTime,
                            )}
                        </Typography>
                    </Stack>
                </Stack>
            </DialogContent>

            <Divider />

            <DialogActions sx={{ p: 2 }}>
                <Button
                    onClick={handleClose}
                    disabled={updateMutation.isPending}
                    color="inherit"
                >
                    Cancel
                </Button>

                <Button
                    variant="contained"
                    onClick={handleSave}
                    disabled={
                        !attendance ||
                        invalidTimings ||
                        !hasChanges ||
                        updateMutation.isPending
                    }
                >
                    {updateMutation.isPending
                        ? "Saving..."
                        : "Save Changes"}
                </Button>
            </DialogActions>
        </Dialog>
    );
}