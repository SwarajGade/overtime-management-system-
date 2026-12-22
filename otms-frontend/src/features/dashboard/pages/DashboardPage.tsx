
import { useState } from "react";

import {
  Alert,
  Box,
  Stack,
  Typography,
  LinearProgress,
} from "@mui/material";

import { useQuery } from "@tanstack/react-query";

import { readApi } from "../../overtime/overtimeApi";
import { getErrorMessage } from "../../../utils/errorUtils";
import { getTodayDate } from "../../../utils/dateUtils";

import DashboardFilters from "../components/DashboardFilters";
import StatCard from "../components/StatCard";
import ApprovalPipeline from "../components/ApprovalPipeline";
import WorkforceSummary from "../../dashboard/components/WorkForceSummary";
import RejectionSummary from "../components/RejectionSummary";

import { primaryMetrics } from "../config/dashboard.config";

import type {
  DashboardSummary,
} from "../types/dashboard.types";
import { Link } from "react-router-dom";
import { useAccess } from "../../auth/hooks/useAccess";


export default function DashboardPage() {

  const [fromDate, setFromDate] =
    useState(getTodayDate());

  const [toDate, setToDate] =
    useState(getTodayDate());

  const invalidRange =
    Boolean(fromDate && toDate) &&
    fromDate > toDate;

  const dashboard = useQuery({
    queryKey: [
      "dashboard",
      fromDate,
      toDate,
    ],

    enabled: !invalidRange,

    queryFn: ({ signal }) =>
      readApi<DashboardSummary>(
        "/dashboard",
        signal,
        {
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        }
      ),
  });

  const data = invalidRange
    ? undefined
    : dashboard.data;
  const access = useAccess();
  const canViewRequests =
    access.data?.permissions.includes("OT_REQUEST_VIEW") ?? false;

  function requestsLink(status?: string) {
    const params = new URLSearchParams();
    if (fromDate) params.set("fromDate", fromDate);
    if (toDate) params.set("toDate", toDate);
    if (status) params.set("status", status);

    const query = params.toString();
    return query ? `/overtime/requests?${query}` : "/overtime/requests";
  }
  return (
    <Stack spacing={3}>

      {/* Dashboard Heading */}
      <Box>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            color: "#0F172A",
            fontSize: {
              xs: "1.5rem",
              md: "1.85rem",
            },
          }}
        >
          Overtime Overview
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 0.5 }}
        >
          Monitor overtime requests,
          approvals and workforce hours.
        </Typography>
      </Box>

      {/* Date Filters */}
      <DashboardFilters
        fromDate={fromDate}
        toDate={toDate}
        onFromDateChange={setFromDate}
        onToDateChange={setToDate}
        onRefresh={() => {
          if (!invalidRange) {
            void dashboard.refetch();
          }
        }}
        refreshing={dashboard.isFetching}
        invalidRange={invalidRange}
      />

      {/* Validation Error */}
      {invalidRange && (
        <Alert severity="error">
          The end date must be on or after
          the start date.
        </Alert>
      )}

      {/* API Error */}
      {!invalidRange && dashboard.isError && (
        <Alert severity="error">
          {getErrorMessage(dashboard.error)}
        </Alert>
      )}

      {/* Loading Indicator */}
      {dashboard.isFetching && !invalidRange && (
        <LinearProgress
          sx={{ borderRadius: 2 }}
        />
      )}

      {/* Primary KPI Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
          gap: 2,
        }}
      >
        {primaryMetrics.map((metric) => {

          const rawValue = data?.[metric.key];

          const value =
            rawValue === undefined
              ? undefined
              : metric.key.endsWith("Minutes")
                ? (rawValue / 60).toFixed(2)
                : rawValue;

          const status =
            metric.key === "draftRequests"
              ? "DRAFT"
              : metric.key === "totalRequests"
                ? undefined
                : "APPROVED";

          const card = (
            <StatCard
              label={metric.label}
              value={value}
              icon={metric.icon}
              color={metric.color}
              backgroundColor={metric.backgroundColor}
              unit={metric.unit}
              loading={dashboard.isLoading && !invalidRange}
            />
          );

          return canViewRequests && !invalidRange ? (
            <Box
              key={metric.key}
              component={Link}
              to={requestsLink(status)}
              sx={{ display: "block", color: "inherit", textDecoration: "none" }}
            >
              {card}
            </Box>
          ) : (
            <Box key={metric.key}>{card}</Box>
          );
        })}
      </Box>

      {/* Approval and Workforce Sections */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            xl: "1.2fr 1fr 1fr",
          },
          gap: 2,
          alignItems: "stretch",
        }}
      >
        <ApprovalPipeline data={data} />

        <WorkforceSummary data={data} />

        <RejectionSummary data={data} />
      </Box>

      {/* Dashboard Footer */}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ textAlign: "right" }}
      >
        Sanghi Enterprise Workspace
        · Overtime Management System
      </Typography>

    </Stack>
  );
}
