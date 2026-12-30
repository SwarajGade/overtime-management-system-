import {
    Box,
    Paper,
    Typography,
    useTheme,
} from "@mui/material";

import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

export interface PerformanceChartRecord {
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

export type PerformanceMetric =
    | "production"
    | "dayAverage"
    | "efficiency"
    | "costPerGram"
    | "cash"
    | "absenteeism";

interface Props {
    title: string;
    data: PerformanceChartRecord[];
    dataKey: PerformanceMetric;
    unit: string;
    color: string;
    getColor?: (value: number | null) => string;
    chartType: "area" | "bar" | "line";
    target?: number;
    height?: number | string;
}

export default function PerformanceMetricChart({
    title,
    data,
    dataKey,
    unit,
    color,
    getColor,
    chartType,
    target,
    height = 240,
}: Props) {
    const theme = useTheme();

    const axisColor = theme.palette.text.secondary;
    const gridColor = theme.palette.divider;

    const isFullHeight = typeof height === "string";

    // Calculate average from the currently supplied records.
    // Null and undefined values are excluded.
    const validValues = data
        .map((record) => record[dataKey])
        .filter(
            (value): value is number =>
                value !== null &&
                value !== undefined &&
                Number.isFinite(value),
        );

    const average =
        validValues.length > 0
            ? validValues.reduce(
                (total, value) => total + value,
                0,
            ) / validValues.length
            : null;

    const formatNumber = (value: number) =>
        new Intl.NumberFormat("en-IN", {
            maximumFractionDigits: 2,
        }).format(value);

    const formatAverage = (value: number) => {
        const formattedValue = formatNumber(value);

        switch (unit) {
            case "%":
                return `${formattedValue}%`;

            case "Grams":
                return `${formattedValue} g`;

            case "Grams / Day":
                return `${formattedValue} g/day`;

            case "₹ / Gram":
                return `₹${formattedValue}/g`;

            case "₹":
                return `₹${formattedValue}`;

            case "Days":
                return `${formattedValue} days`;

            default:
                return `${formattedValue} ${unit}`;
        }
    };

    const axisProps = {
        tick: {
            fill: axisColor,
            fontSize: 11,
        },
        tickLine: false,
        axisLine: {
            stroke: gridColor,
        },
    };

    const tooltipProps = {
        contentStyle: {
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${gridColor}`,
            borderRadius: 8,
            color: theme.palette.text.primary,
            fontSize: 12,
            padding: "8px 12px",
        },
    };

    const chartMargin = {
        top: 12,
        right: 12,
        left: 0,
        bottom: 8,
    };

    const commonElements = () => (
        <>
            <CartesianGrid
                strokeDasharray="3 3"
                stroke={gridColor}
                vertical={false}
            />

            <XAxis
                dataKey="period"
                {...axisProps}
                minTickGap={20}
                interval="preserveStartEnd"
                angle={isFullHeight ? -20 : 0}
                textAnchor={isFullHeight ? "end" : "middle"}
                height={isFullHeight ? 65 : 30}
                tickMargin={isFullHeight ? 10 : 5}
            />

            <YAxis
                {...axisProps}
                width={55}
            />

            <Tooltip {...tooltipProps} />

            {/* Target reference line */}
            {/* {target !== undefined && (
                <ReferenceLine
                    y={target}
                    stroke={theme.palette.warning.main}
                    strokeDasharray="5 5"
                    ifOverflow="extendDomain"
                    label={{
                        value: `Target ${target}${unit}`,
                        position: "insideTopRight",
                        fontSize: 10,
                        fill: theme.palette.warning.main,
                    }}
                />
            )} */}

            {/* Target reference line */}
            {target !== undefined && (
                <ReferenceLine
                    y={target}
                    stroke="#1e4b04"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    ifOverflow="extendDomain"
                    label={{
                        value: `Target: ${target}${unit}`,
                        position: "insideTopRight",
                        fontSize: 10,
                        fontWeight: 700,
                        fill: "#068306",
                        offset: 2,
                    }}
                />
            )}
            {/* Average reference line */}
            {average !== null && (
                <ReferenceLine
                    y={average}
                    stroke="#acd418"
                    strokeWidth={2}
                    strokeDasharray="7 5"
                    ifOverflow="extendDomain"
                    label={{
                        value: `Avg: ${formatAverage(average)}`,
                        position: "insideTopRight",
                        fontSize: 11,
                        fontWeight: 700,
                        fill: "#442705",
                    }}
                />
            )}
        </>
    );

    const hasData = validValues.length > 0;

    return (
        <Paper
            variant="outlined"
            sx={{
                p: 2,
                borderRadius: 2,
                minWidth: 0,

                height: isFullHeight ? "100%" : "auto",

                display: "flex",
                flexDirection: "column",

                transition: "border-color 0.2s ease",

                "&:hover": {
                    borderColor: "primary.light",
                },
            }}
        >
            {/* Chart header */}
            <Box
                sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 1.5,
                    flexWrap: "wrap",
                    flexShrink: 0,
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="subtitle1"
                        sx={{
                            fontWeight: 700,
                            lineHeight: 1.4,
                        }}
                    >
                        {title}
                    </Typography>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        Period-wise {title.toLowerCase()} trend ({unit})
                    </Typography>
                </Box>

                {/* Average summary */}
                <Box
                    sx={{
                        px: 1.5,
                        py: 1,
                        minWidth: 125,
                        borderRadius: 1.5,
                        bgcolor:
                            theme.palette.mode === "dark"
                                ? "action.hover"
                                : `${color}12`,
                        border: "1px solid",
                        borderColor:
                            theme.palette.mode === "dark"
                                ? "divider"
                                : `${color}30`,
                    }}
                >
                    <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                            display: "block",
                            whiteSpace: "nowrap",
                        }}
                    >
                        Average (Selected Periods)
                    </Typography>

                    <Typography
                        variant="subtitle1"
                        sx={{
                            fontWeight: 800,
                            color,
                            lineHeight: 1.4,
                        }}
                    >
                        {average !== null
                            ? formatAverage(average)
                            : "—"}
                    </Typography>
                </Box>
            </Box>

            {/* Chart */}
            <Box
                sx={{
                    width: "100%",
                    height: isFullHeight ? undefined : height,
                    flex: isFullHeight ? 1 : "none",
                    minHeight: isFullHeight ? 0 : height,
                    minWidth: 0,
                    mt: 1.5,
                }}
            >
                {!hasData ? (
                    <Box
                        sx={{
                            height: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            No performance data available
                        </Typography>
                    </Box>
                ) : (
                    <ResponsiveContainer
                        width="100%"
                        height="100%"
                    >
                        {chartType === "bar" ? (
                            <BarChart
                                data={data}
                                margin={chartMargin}
                            >
                                {commonElements()}

                                <Bar
                                    dataKey={dataKey}
                                    name={title}
                                    fill={color}
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={45}
                                >
                                    {data.map((record) => {
                                        const value = record[dataKey];

                                        const metricColor = getColor
                                            ? getColor(value)
                                            : color;

                                        return (
                                            <Cell
                                                key={record.id}
                                                fill={metricColor}
                                            />
                                        );
                                    })}
                                </Bar>
                            </BarChart>
                        ) : chartType === "line" ? (
                            <LineChart
                                data={data}
                                margin={chartMargin}
                            >
                                {commonElements()}

                                <Line
                                    type="monotone"
                                    dataKey={dataKey}
                                    name={title}
                                    stroke={color}
                                    strokeWidth={2.5}
                                    connectNulls={false}
                                    dot={{ r: 3 }}
                                    activeDot={{ r: 5 }}
                                />
                            </LineChart>
                        ) : (
                            <AreaChart
                                data={data}
                                margin={chartMargin}
                            >
                                {commonElements()}

                                <Area
                                    type="monotone"
                                    dataKey={dataKey}
                                    name={title}
                                    stroke={color}
                                    strokeWidth={2.5}
                                    fill={color}
                                    fillOpacity={0.12}
                                    connectNulls={false}
                                    dot={{ r: 3 }}
                                    activeDot={{ r: 5 }}
                                />
                            </AreaChart>
                        )}
                    </ResponsiveContainer>
                )}
            </Box>
        </Paper>
    );
}