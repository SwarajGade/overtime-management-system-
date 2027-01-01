import { useState } from "react";

import {
    Alert,
    Autocomplete,
    Button,
    CircularProgress,
    Paper,
    Stack,
    TextField,
} from "@mui/material";

import PageHeader from "../../../components/common/PageHeader";

import { getErrorMessage } from "../../../utils/errorUtils";

import { useCells } from "../hooks/useCells";

import {
    useDailyProductivity,
} from "../hooks/useDailyProductivity";

import CellMainKarigersTable from
    "../components/CellMainKarigersTable";

function getToday(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

export default function DailyProductivityPage() {
    const today = getToday();

    const [selectedCellId, setSelectedCellId] =
        useState<number | null>(null);

    const [fromDate, setFromDate] = useState(
        () => `${getToday().slice(0, 7)}-01`,
    );

    const [toDate, setToDate] = useState(getToday);

    // Load active cells.
    const cellsQuery = useCells();

    const cells = cellsQuery.data ?? [];

    const selectedCell =
        cells.find((cell) => cell.id === selectedCellId) ??
        null;

    const isValidDateRange =
        Boolean(fromDate) &&
        Boolean(toDate) &&
        fromDate <= toDate &&
        toDate <= today &&
        (
            new Date(toDate).getTime() -
            new Date(fromDate).getTime()
        ) / 86_400_000 <= 30;

    // NEW: Retrieve productivity workforce summary.
    const productivityQuery = useDailyProductivity(
        isValidDateRange
            ? selectedCell?.id ?? null
            : null,
        fromDate,
        toDate,
    );

    const rows = productivityQuery.data ?? [];

    return (
        <Stack spacing={3} sx={{ maxWidth: 1440, mx: "auto", width: "100%" }}>
            <PageHeader title="Daily Productivity" />

            {/* Filters */}
            <Paper
                variant="outlined"
                sx={{
                    p: 3,
                    borderRadius: 3,
                    borderColor: "#E2E8F0",
                    boxShadow: "0 8px 24px rgba(7, 27, 85, 0.05)",
                }}
            >
                <Stack spacing={2}>
                    {cellsQuery.isError && (
                        <Alert
                            severity="error"
                            action={
                                <Button
                                    color="inherit"
                                    size="small"
                                    onClick={() =>
                                        void cellsQuery.refetch()
                                    }
                                >
                                    Retry
                                </Button>
                            }
                        >
                            {getErrorMessage(cellsQuery.error)}
                        </Alert>
                    )}

                    <Stack
                        direction={{
                            xs: "column",
                            md: "row",
                        }}
                        spacing={2}
                        sx={{
                            alignItems: {
                                xs: "stretch",
                                md: "center",
                            },
                        }}
                    >
                        {/* Cell Selection */}
                        <Autocomplete
                            options={cells}
                            value={selectedCell}
                            loading={cellsQuery.isPending}
                            disabled={cellsQuery.isError}
                            getOptionLabel={(option) =>
                                option.name
                            }
                            isOptionEqualToValue={(
                                option,
                                value,
                            ) => option.id === value.id}
                            onChange={(_, value) => {
                                setSelectedCellId(
                                    value?.id ?? null,
                                );
                            }}
                            noOptionsText="No active cells found"
                            sx={{
                                width: {
                                    xs: "100%",
                                    md: 340,
                                },
                            }}
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    label="Select Cell"
                                    placeholder="Search cell"
                                    slotProps={{
                                        ...params.slotProps,
                                        input: {
                                            ...params.slotProps.input,
                                            endAdornment: (
                                                <>
                                                    {cellsQuery.isPending && (
                                                        <CircularProgress
                                                            color="inherit"
                                                            size={18}
                                                        />
                                                    )}

                                                    {
                                                        params
                                                            .slotProps
                                                            .input
                                                            .endAdornment
                                                    }
                                                </>
                                            ),
                                        },
                                    }}
                                />
                            )}
                        />

                        {/* From Date */}
                        <TextField
                            label="From Date"
                            type="date"
                            value={fromDate}
                            onChange={(event) =>
                                setFromDate(event.target.value)
                            }
                            slotProps={{
                                inputLabel: {
                                    shrink: true,
                                },
                                htmlInput: {
                                    max: toDate || today,
                                },
                            }}
                            sx={{
                                width: {
                                    xs: "100%",
                                    md: 190,
                                },
                            }}
                        />

                        {/* To Date */}
                        <TextField
                            label="To Date"
                            type="date"
                            value={toDate}
                            onChange={(event) =>
                                setToDate(event.target.value)
                            }
                            slotProps={{
                                inputLabel: {
                                    shrink: true,
                                },
                                htmlInput: {
                                    min: fromDate,
                                    max: today,
                                },
                            }}
                            sx={{
                                width: {
                                    xs: "100%",
                                    md: 190,
                                },
                            }}
                        />
                    </Stack>

                    {!isValidDateRange && (
                        <Alert severity="warning">
                            Select a valid date range of up to
                            31 days, ending today or earlier.
                        </Alert>
                    )}
                </Stack>
            </Paper>

            {/* Workforce Summary */}
            {selectedCell && isValidDateRange && (
                <>
                    {productivityQuery.isError ? (
                        <Alert
                            severity="error"
                            action={
                                <Button
                                    color="inherit"
                                    size="small"
                                    onClick={() =>
                                        void productivityQuery.refetch()
                                    }
                                >
                                    Retry
                                </Button>
                            }
                        >
                            {getErrorMessage(
                                productivityQuery.error,
                            )}
                        </Alert>
                    ) : (
                        <CellMainKarigersTable
                            rows={rows}
                            loading={
                                productivityQuery.isFetching
                            }
                            cellName={selectedCell.name}
                        />
                    )}
                </>
            )}
        </Stack>
    );
}
