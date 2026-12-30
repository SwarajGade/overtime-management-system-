import { Box, Paper, Typography, useTheme } from "@mui/material";

import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

export interface PerformanceChartRecord {
    year: number;
    month: number;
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
    chartType: "area" | "bar" | "line";
    target?: number;
}

export default function PerformanceMetricChart({
    title,
    data,
    dataKey,
    unit,
    color,
    chartType,
    target,
}: Props) {
    const theme = useTheme();

    const axisColor = theme.palette.text.secondary;
    const gridColor = theme.palette.divider;

    const axisProps = {
        tick: {
            fill: axisColor,
            fontSize: 12,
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
            borderRadius: 10,
            color: theme.palette.text.primary,
        },
    };

    const chartMargin = {
        top: 20,
        right: 20,
        left: 10,
        bottom: 15,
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
                minTickGap={15}
                label={{
                    value: "Performance Period",
                    position: "insideBottom",
                    offset: -10,
                    fill: axisColor,
                    fontSize: 12,
                }}
            />

            <YAxis
                {...axisProps}
                width={65}
                label={{
                    value: unit,
                    angle: -90,
                    position: "insideLeft",
                    fill: axisColor,
                    fontSize: 12,
                }}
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
                        fontSize: 11,
                    }}
                />
            )}
        </>
    );

    const hasData = data.some(
        (record) => record[dataKey] !== null,
    );

    return (
        <Paper
            variant="outlined"
            sx={{
                p: 3,
                borderRadius: 3,
                minWidth: 0,
                height: "100%",
            }}
        >
            <Typography
                variant="h6"
                sx={{
                    fontWeight: 700,
                    mb: 0.5,
                }}
            >
                {title}
            </Typography>

            <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mb: 2 }}
            >
                Period-wise {title.toLowerCase()} trend
            </Typography>

            <Box
                sx={{
                    width: "100%",
                    height: 300,
                    minWidth: 0,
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
                        <Typography color="text.secondary">
                            No performance data available
                        </Typography>
                    </Box>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        {chartType === "bar" ? (
                            <BarChart data={data} margin={chartMargin}>
                                {commonElements()}

                                <Bar
                                    dataKey={dataKey}
                                    name={title}
                                    fill={color}
                                    radius={[5, 5, 0, 0]}
                                    maxBarSize={55}
                                />
                            </BarChart>
                        ) : chartType === "line" ? (
                            <LineChart data={data} margin={chartMargin}>
                                {commonElements()}

                                <Line
                                    type="monotone"
                                    dataKey={dataKey}
                                    name={title}
                                    stroke={color}
                                    strokeWidth={3}
                                    connectNulls={false}
                                    dot={{ r: 4 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        ) : (
                            <AreaChart data={data} margin={chartMargin}>
                                {commonElements()}

                                <Area
                                    type="monotone"
                                    dataKey={dataKey}
                                    name={title}
                                    stroke={color}
                                    strokeWidth={3}
                                    fill={color}
                                    fillOpacity={0.15}
                                    connectNulls={false}
                                    dot={{ r: 4 }}
                                    activeDot={{ r: 6 }}
                                />
                            </AreaChart>
                        )}
                    </ResponsiveContainer>
                )}
            </Box>
        </Paper>
    );
}