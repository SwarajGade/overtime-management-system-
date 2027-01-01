import { useContext, useState } from "react";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";

import {
    Alert,
    Autocomplete,
    Button,
    Box,
    CircularProgress,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

import Header from "../../../layouts/Header";
import { DashboardLayoutContext } from "../../../layouts/DashboardLayout";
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
    const layoutContext = useContext(DashboardLayoutContext);
    const onMenuClick = layoutContext?.onMenuClick;
    const today = getToday();

    const [selectedCellId, setSelectedCellId] =
        useState<number | null>(null);

    const [selectedDate, setSelectedDate] = useState(getToday);

    // Load active cells.
    const cellsQuery = useCells();

    const cells = cellsQuery.data ?? [];

    const selectedCell =
        cells.find((cell) => cell.id === selectedCellId) ??
        null;

    const isValidDate = Boolean(selectedDate) && selectedDate <= today;

    // NEW: Retrieve productivity workforce summary.
    const productivityQuery = useDailyProductivity(
        isValidDate
            ? selectedCell?.id ?? null
            : null,
        selectedDate,
        selectedDate,
    );

    const rows = productivityQuery.data ?? [];

    const filterControlSx = {
        "& .MuiInputLabel-root": {
            color: "#D0DDF0",
            "&.Mui-focused": { color: "#F5CC52" },
        },
        "& .MuiOutlinedInput-root": {
            minHeight: 48,
            color: "#FFFFFF",
            backgroundColor: "#0C234A",
            borderRadius: "10px",
            "& fieldset": { borderColor: "#2675BB" },
            "&:hover fieldset": { borderColor: "#65B8FF" },
            "&.Mui-focused fieldset": { borderColor: "#F5CC52", borderWidth: 1.5 },
        },
        "& .MuiSvgIcon-root": { color: "#D0DDF0" },
        "& input": { color: "#FFFFFF" },
        "& input::-webkit-calendar-picker-indicator": {
            filter: "invert(1)",
            opacity: 0.9,
            cursor: "pointer",
        },
    };
    const cellControlSx = {
        ...filterControlSx,
        "& .MuiOutlinedInput-root": {
            minHeight: 44,
            color: "#FFFFFF",
            background: "linear-gradient(110deg, #0C234A 0%, #102B59 100%)",
            borderRadius: "999px",
            boxShadow: "0 0 12px rgba(245, 204, 82, 0.14)",
            "& fieldset": { borderColor: "rgba(245, 204, 82, 0.9)", borderWidth: 1.2 },
            "&:hover fieldset": { borderColor: "#FFE080", borderWidth: 1.5 },
            "&.Mui-focused fieldset": { borderColor: "#F5CC52", borderWidth: 1.6 },
        },
        "& .MuiAutocomplete-input": { pl: "16px !important", fontWeight: 700, color: "#F5CC52" },
        "& .MuiAutocomplete-input::placeholder": { color: "#D8B950", opacity: 0.86 },
        "& .MuiAutocomplete-clearIndicator, & .MuiAutocomplete-popupIndicator, & .MuiSvgIcon-root": {
            color: "#F5CC52",
        },
    };

    return (
        <Stack spacing={2} sx={{ width: "100%", minHeight: "100%", color: "#FFFFFF" }}>
            <Header
                title="Daily Productivity Dashboard"
                dashboardHeader
                dashboardSubtitle="Together We Achieve More"
                onMenuClick={onMenuClick}
            >
                <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    useFlexGap
                    sx={{ width: "100%", minWidth: 0, flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end" }}
                >
                    <Autocomplete
                        options={cells}
                        value={selectedCell}
                        loading={cellsQuery.isPending}
                        disabled={cellsQuery.isError}
                        getOptionLabel={(option) => option.code ? `Cell: ${option.code}` : option.name}
                        isOptionEqualToValue={(option, value) => option.id === value.id}
                        onChange={(_, value) => setSelectedCellId(value?.id ?? null)}
                        noOptionsText="No active cells found"
                        sx={{
                            ...cellControlSx,
                            width: { xs: "100%", sm: 164, xl: 180 },
                        }}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                placeholder="Select Cell"
                                sx={cellControlSx}
                                slotProps={{
                                    ...params.slotProps,
                                    input: {
                                        ...params.slotProps.input,
                                        endAdornment: (
                                            <>
                                                {cellsQuery.isPending && <CircularProgress color="inherit" size={18} />}
                                                {params.slotProps.input.endAdornment}
                                            </>
                                        ),
                                    },
                                }}
                            />
                        )}
                    />
                    <Stack
                        component="label"
                        direction="row"
                        spacing={1}
                        sx={{
                            position: "relative",
                            width: { xs: "100%", sm: 184, xl: 196 },
                            minHeight: 48,
                            px: 1.4,
                            alignItems: "center",
                            border: "1px solid rgba(40, 120, 184, 0.92)",
                            borderRadius: "999px",
                            color: "#FFFFFF",
                            background: "linear-gradient(110deg, #0C234A 0%, #102B59 100%)",
                            boxShadow: "0 0 10px rgba(8, 123, 255, 0.12)",
                            transition: "border-color 160ms ease, box-shadow 160ms ease",
                            "&:hover": {
                                borderColor: "#65B8FF",
                                boxShadow: "0 0 12px rgba(8, 123, 255, 0.22)",
                            },
                            "&:focus-within": {
                                borderColor: "#087BFF",
                                boxShadow: "0 0 0 2px rgba(8, 123, 255, 0.25)",
                            },
                        }}
                    >
                        <CalendarMonthOutlinedIcon sx={{ color: "#FFFFFF", fontSize: 22, flexShrink: 0 }} />
                        <Stack spacing={0} sx={{ minWidth: 0, flexGrow: 1, lineHeight: 1.05 }}>
                            <Typography sx={{ color: "#FFFFFF", fontSize: "0.84rem", fontWeight: 650, whiteSpace: "nowrap" }}>
                                {selectedDate
                                    ? new Intl.DateTimeFormat("en-GB", {
                                        day: "2-digit",
                                        month: "2-digit",
                                        year: "numeric",
                                    }).format(new Date(`${selectedDate}T12:00:00`)).replaceAll("/", "-")
                                    : "Select date"}
                            </Typography>
                            <Typography sx={{ color: "#D0DDF0", fontSize: "0.68rem" }}>
                                {selectedDate
                                    ? new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(new Date(`${selectedDate}T12:00:00`))
                                    : "Choose a date"}
                            </Typography>
                        </Stack>
                        <Box
                            component="input"
                            type="date"
                            aria-label="Select date"
                            value={selectedDate}
                            max={today}
                            onChange={(event) => setSelectedDate(event.target.value)}
                            onClick={(event) => {
                                try {
                                    event.currentTarget.showPicker();
                                } catch {
                                    event.currentTarget.focus();
                                }
                            }}
                            sx={{
                                position: "absolute",
                                inset: 0,
                                width: "100%",
                                height: "100%",
                                opacity: 0,
                                cursor: "pointer",
                            }}
                        />
                    </Stack>
                </Stack>
            </Header>

            {cellsQuery.isError && (
                <Alert
                    severity="error"
                    action={<Button color="inherit" size="small" onClick={() => void cellsQuery.refetch()}>Retry</Button>}
                >
                    {getErrorMessage(cellsQuery.error)}
                </Alert>
            )}

            {!isValidDate && (
                <Alert severity="warning">
                    Select a valid date ending today or earlier.
                </Alert>
            )}

            {/* Workforce Summary */}
            {selectedCell && isValidDate && (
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
