import { useId, useState } from "react";
import {
    Box,
    Chip,
    Dialog,
    DialogContent,
    DialogTitle,
    Divider,
    IconButton,
    Paper,
    Stack,
    ToggleButton,
    ToggleButtonGroup,
    Tooltip as MuiTooltip,
    Typography,
    alpha,
    useMediaQuery,
    useTheme,
} from "@mui/material";
import FullscreenOutlinedIcon from "@mui/icons-material/FullscreenOutlined";
import FullscreenExitOutlinedIcon from "@mui/icons-material/FullscreenExitOutlined";
import {
    Area,
    Bar,
    CartesianGrid,
    ComposedChart,
    LabelList,
    ReferenceArea,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import type { BarShapeProps } from "recharts";
import type { PerformancePeriod } from "./employeePerformance.types";

type ChartStyle = "lollipop" | "mountain";

interface Props {
    periods: PerformancePeriod[];
}

interface ChartPoint {
    period: string;
    efficiency: number | null;
}

const percentFormat = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
});
const formatPercent = (value: number) => `${percentFormat.format(value)}%`;

export default function EfficiencyChart({ periods }: Props) {
    const theme = useTheme();
    const smallScreen = useMediaQuery(theme.breakpoints.down("sm"));
    const [expanded, setExpanded] = useState(false);
    const [chartStyle, setChartStyle] = useState<ChartStyle>("lollipop");
    const dialogTitleId = useId();
    const gradientId = `efficiency-${dialogTitleId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

    const data: ChartPoint[] = periods.map((period, index) => ({
        period: period.period?.trim() || `Period ${index + 1}`,
        efficiency:
            typeof period.efficiency === "number" &&
                Number.isFinite(period.efficiency) &&
                period.efficiency >= 0
                ? period.efficiency
                : null,
    }));

    const reported = data.filter(
        (point): point is ChartPoint & { efficiency: number } =>
            point.efficiency !== null,
    );
    const average = reported.length
        ? reported.reduce((sum, point) => sum + point.efficiency, 0) /
        reported.length
        : undefined;
    const targetMet = reported.filter((point) => point.efficiency >= 100).length;
    const lowest = reported.length
        ? reported.reduce((a, b) => (a.efficiency <= b.efficiency ? a : b))
        : undefined;
    const highest = reported.length
        ? reported.reduce((a, b) => (a.efficiency >= b.efficiency ? a : b))
        : undefined;

    // Keep a zero baseline and evenly spaced ticks for honest comparisons.
    const maxValue = highest?.efficiency ?? 100;
    const step = maxValue > 250 ? Math.ceil(maxValue / 6 / 25) * 25 : 25;
    const upperBound = Math.max(125, Math.ceil((maxValue + 10) / step) * step);
    const ticks = Array.from(
        { length: Math.floor(upperBound / step) + 1 },
        (_, index) => index * step,
    );

    const dark = theme.palette.mode === "dark";
    const colors = dark
        ? { error: "#F87171", warning: "#FBBF24", success: "#34D399" }
        : { error: "#E5484D", warning: "#D89A23", success: "#16A574" };

    function markerColor(value: number) {
        if (value < 90) return colors.error;
        if (value < 100) return colors.warning;
        return colors.success;
    }

    const monthly =
        data.length === 12 &&
        data.every(({ period }) =>
            /^(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)$/i.test(period),
        );
    const periodUnit = monthly ? "months" : "periods";
    const subtitle = `${monthly ? "Twelve-month performance overview" : "Performance overview"} · Target: 100% · ${reported.length} of ${data.length} ${periodUnit} reported`;

    function renderLegend() {
        return (
            <Stack
                direction="row"
                sx={{
                    flexWrap: "wrap",
                    gap: 1,
                    justifyContent: { xs: "flex-start", sm: "flex-end" },
                }}
            >
                {[
                    { color: colors.error, label: "Below 90%" },
                    { color: colors.warning, label: "90% to below 100%" },
                    { color: colors.success, label: "≥100% Target Met" },
                ].map(({ color, label }) => (
                    <Chip
                        key={label}
                        label={label}
                        size="small"
                        sx={{
                            bgcolor: alpha(color, dark ? 0.22 : 0.13),
                            color: dark ? color : theme.palette.text.primary,
                            "& .MuiChip-label": {
                                color: dark ? color : color === colors.error ? "#9F2830" : color === colors.warning ? "#81570C" : "#08734F",
                                fontWeight: 600,
                            },
                            borderRadius: "999px",
                        }}
                    />
                ))}
            </Stack>
        );
    }

    function renderChartControls() {
        return (
            <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={1.5}
                sx={{ justifyContent: "space-between", alignItems: { md: "center" }, minWidth: 0 }}
            >
                <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={chartStyle}
                    aria-label="Efficiency chart style"
                    onChange={(_, nextStyle: ChartStyle | null) => {
                        if (nextStyle !== null) setChartStyle(nextStyle);
                    }}
                    sx={{
                        alignSelf: { xs: "flex-start", md: "center" },
                        "& .MuiToggleButton-root": { px: 2, textTransform: "none", fontWeight: 600 },
                    }}
                >
                    <ToggleButton value="lollipop" aria-label="Lollipop chart">
                        Lollipop
                    </ToggleButton>
                    <ToggleButton value="mountain" aria-label="Mountain chart">
                        Mountain
                    </ToggleButton>
                </ToggleButtonGroup>
                {renderLegend()}
            </Stack>
        );
    }

    function renderSummary() {
        const summary = [
            { label: monthly ? "Average of reported months" : "Average efficiency", value: average === undefined ? "—" : formatPercent(average) },
            { label: monthly ? "Months at target" : "Periods at target", value: reported.length ? `${targetMet} / ${reported.length}` : "—" },
            { label: monthly ? "Lowest month" : "Lowest period", value: lowest ? `${formatPercent(lowest.efficiency)} (${lowest.period})` : "—" },
            { label: monthly ? "Highest month" : "Highest period", value: highest ? `${formatPercent(highest.efficiency)} (${highest.period})` : "—" },
        ];

        return (
            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" },
                    gap: 2.5,
                    minWidth: 0,
                }}
            >
                {summary.map(({ label, value }) => (
                    <Box key={label} sx={{ minWidth: 0 }}>
                        <Typography variant="body2" color="text.secondary">
                            {label}
                        </Typography>
                        <Typography
                            variant="subtitle1"
                            sx={{ fontWeight: 700, overflowWrap: "anywhere", fontVariantNumeric: "tabular-nums" }}
                        >
                            {value}
                        </Typography>
                    </Box>
                ))}
            </Box>
        );
    }

    function renderChart(fullScreen: boolean) {
        if (!reported.length) {
            return (
                <Box sx={{ display: "grid", placeItems: "center", minHeight: 180, height: "100%" }}>
                    <Typography color="text.secondary">No efficiency data available.</Typography>
                </Box>
            );
        }

        const showLabels = data.length <= (smallScreen ? 8 : fullScreen ? 25 : 15);
        const dense = data.length > 50;
        const showDots = data.length <= 50;
        const labelColor = theme.palette.text.secondary;
        const viewGradientId = `${gradientId}-${fullScreen ? "expanded" : "inline"}`;

        function renderLollipop(props: BarShapeProps) {
            const { x, y, width, height, payload } = props;
            const value: unknown = payload?.efficiency;
            if (
                typeof value !== "number" ||
                ![x, y, width, height].every(Number.isFinite)
            ) {
                return <g />;
            }

            const cx = x + width / 2;
            const bottom = y + height;
            const top = value === 0 ? bottom : y;
            const color = markerColor(value);
            const radius = Math.min(showLabels ? 6.5 : 4, Math.max(1, width * 0.7));
            const stemWidth = Math.min(dense ? 1.5 : 3.5, Math.max(0.6, width * 0.45));

            return (
                <g>
                    <line
                        x1={cx}
                        x2={cx}
                        y1={bottom}
                        y2={top}
                        stroke={color}
                        strokeWidth={stemWidth}
                        strokeLinecap="round"
                    />
                    {(showDots || value === 0) && (
                        <circle cx={cx} cy={top} r={radius} fill={color} />
                    )}
                    {showLabels && (
                        <text
                            x={cx}
                            y={top - radius - 7}
                            fill={color}
                            fontSize={smallScreen ? 11 : 13}
                            fontWeight={600}
                            textAnchor="middle"
                        >
                            {formatPercent(value)}
                        </text>
                    )}
                </g>
            );
        }

        return (
            <Box
                sx={{
                    width: "100%",
                    height: fullScreen ? "100%" : { xs: 350, sm: 450, lg: 500 },
                    minWidth: 0,
                }}
            >
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                        data={data}
                        margin={{ top: 30, right: smallScreen ? 12 : 90, bottom: 12, left: 0 }}
                        barCategoryGap="25%"
                        accessibilityLayer
                    >
                        <defs>
                            <linearGradient id={viewGradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={theme.palette.primary.main} stopOpacity={0.42} />
                                <stop offset="100%" stopColor={theme.palette.primary.main} stopOpacity={0.02} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid stroke={theme.palette.divider} vertical={chartStyle === "lollipop"} />
                        <XAxis
                            dataKey="period"
                            axisLine={{ stroke: theme.palette.divider }}
                            tickLine={false}
                            tickMargin={12}
                            tick={{ fontSize: 11, fill: labelColor }}
                            minTickGap={smallScreen ? 16 : 20}
                            tickFormatter={(value: string) => monthly ? value.slice(0, 3) : value}
                        />
                        <YAxis
                            domain={[0, upperBound]}
                            ticks={ticks}
                            tickFormatter={(value) => `${value}%`}
                            axisLine={false}
                            tickLine={false}
                            width={52}
                            tick={{ fontSize: 12, fill: labelColor }}
                        />
                        <ReferenceArea
                            y1={90}
                            y2={100}
                            fill={colors.warning}
                            fillOpacity={dark ? 0.18 : 0.10}
                            stroke="none"
                            label={smallScreen ? undefined : {
                                value: "90–100% zone",
                                position: "right",
                                fill: theme.palette.text.secondary,
                                fontSize: 10,
                            }}
                        />
                        <ReferenceLine
                            y={100}
                            stroke={theme.palette.text.secondary}
                            strokeWidth={1.5}
                            strokeDasharray="5 4"
                            label={{
                                value: "100% target",
                                position: smallScreen ? "insideTopRight" : "right",
                                fill: theme.palette.text.primary,
                                fontSize: 11,
                                fontWeight: 600,
                            }}
                        />
                        <Tooltip
                            cursor={{ fill: theme.palette.action.hover }}
                            formatter={(value: unknown) =>
                                typeof value === "number" ? formatPercent(value) : "—"
                            }
                            contentStyle={{
                                backgroundColor: theme.palette.background.paper,
                                color: theme.palette.text.primary,
                                border: `1px solid ${theme.palette.divider}`,
                                borderRadius: 8,
                            }}
                        />
                        {chartStyle === "lollipop" ? (
                            <Bar
                                dataKey="efficiency"
                                name="Efficiency"
                                fill={colors.success}
                                maxBarSize={18}
                                minPointSize={1}
                                shape={renderLollipop}
                                isAnimationActive={false}
                            />
                        ) : (
                            <Area
                                type="linear"
                                dataKey="efficiency"
                                name="Efficiency"
                                stroke={theme.palette.primary.main}
                                strokeWidth={2.5}
                                fill={`url(#${viewGradientId})`}
                                baseValue={0}
                                connectNulls={false}
                                isAnimationActive={false}
                                dot={showDots ? (props) => {
                                    const { cx, cy, payload } = props;
                                    const value: unknown = payload?.efficiency;
                                    if (typeof value !== "number" || cx == null || cy == null) {
                                        return <circle key={props.key} r={0} />;
                                    }
                                    return (
                                        <circle
                                            key={props.key}
                                            cx={cx}
                                            cy={cy}
                                            r={4.5}
                                            fill={markerColor(value)}
                                            stroke={theme.palette.background.paper}
                                            strokeWidth={1.5}
                                        />
                                    );
                                } : false}
                                activeDot={{ r: 6 }}
                            >
                                {showLabels && (
                                    <LabelList
                                        dataKey="efficiency"
                                        position="top"
                                        formatter={(value: unknown) => typeof value === "number" ? formatPercent(value) : ""}
                                        style={{ fontSize: 12, fontWeight: 600, fill: theme.palette.text.primary }}
                                    />
                                )}
                            </Area>
                        )}
                    </ComposedChart>
                </ResponsiveContainer>
            </Box>
        );
    }

    return (
        <>
            <Paper
                variant="outlined"
                sx={{ p: { xs: 2, md: 3 }, minWidth: 0, borderRadius: 2 }}
            >
                <Stack spacing={2.5}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
                        <Box sx={{ minWidth: 0 }}>
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                Employee Efficiency Trend
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                {subtitle}
                            </Typography>
                        </Box>
                        <MuiTooltip title="Open full-screen chart">
                            <IconButton aria-label="Open full-screen efficiency chart" onClick={() => setExpanded(true)}>
                                <FullscreenOutlinedIcon />
                            </IconButton>
                        </MuiTooltip>
                    </Stack>
                    {renderChartControls()}
                    {renderChart(false)}
                    <Divider />
                    {renderSummary()}
                </Stack>
            </Paper>

            <Dialog
                fullScreen
                open={expanded}
                onClose={() => setExpanded(false)}
                aria-labelledby={dialogTitleId}
            >
                <DialogTitle
                    id={dialogTitleId}
                    component="div"
                    sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2 }}
                >
                    <Box sx={{ minWidth: 0 }}>
                        <Typography variant="h5" sx={{ fontWeight: 700 }}>
                            Employee Efficiency Trend
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {subtitle}
                        </Typography>
                    </Box>
                    <MuiTooltip title="Exit full-screen">
                        <IconButton aria-label="Close full-screen efficiency chart" onClick={() => setExpanded(false)}>
                            <FullscreenExitOutlinedIcon />
                        </IconButton>
                    </MuiTooltip>
                </DialogTitle>
                <DialogContent
                    dividers
                    sx={{ display: "flex", flexDirection: "column", gap: 2, minHeight: 0, p: { xs: 2, md: 3 } }}
                >
                    {renderChartControls()}
                    <Box sx={{ flex: 1, minHeight: 200, minWidth: 0, position: "relative" }}>
                        {expanded && renderChart(true)}
                    </Box>
                    <Divider />
                    {renderSummary()}
                </DialogContent>
            </Dialog>
        </>
    );
}
