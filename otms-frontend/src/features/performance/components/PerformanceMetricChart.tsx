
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

    // A string height is used by the full-screen chart.
    const isFullHeight = typeof height === "string";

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

            {target !== undefined && (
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
            )}
        </>
    );

    const hasData = data.some(
        (record) =>
            record[dataKey] !== null &&
            record[dataKey] !== undefined,
    );

    return (
        <Paper
            variant="outlined"
            sx={{
                p: 2,
                borderRadius: 2,
                minWidth: 0,

                // Normal dashboard: automatic card height.
                // Full-screen: fill available height.
                height: isFullHeight ? "100%" : "auto",

                display: "flex",
                flexDirection: "column",

                transition: "border-color 0.2s ease",

                "&:hover": {
                    borderColor: "primary.light",
                },
            }}
        >
            <Typography
                variant="subtitle1"
                sx={{
                    fontWeight: 700,
                    lineHeight: 1.4,
                    flexShrink: 0,
                }}
            >
                {title}
            </Typography>

            <Typography
                variant="caption"
                color="text.secondary"
                sx={{ flexShrink: 0 }}
            >
                Period-wise {title.toLowerCase()} trend ({unit})
            </Typography>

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
