
import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { overtimeCalculationApi } from "../api/overtimeCalculationApi";

import OvertimeCalculationBackfillDialog from "../components/OvertimeCalculationBackfillDialog";

import OvertimeCalculationDetailsDialog from "../components/OvertimeCalculationDetailsDialog";

import OvertimeCalculationFilters from "../components/OvertimeCalculationFilters";

import OvertimeCalculationJobsTable from "../components/OvertimeCalculationJobsTable";

import OvertimeCalculationSummaryCards from "../components/OvertimeCalculationSummaryCards";

import OvertimeCalculationTable from "../components/OvertimeCalculationTable";

import OvertimeRecalculationDialog from "../components/OvertimeRecalculationDialog";

import { useOvertimeCalculationJobs } from "../hooks/useOvertimeCalculationJobs";

import { useOvertimeCalculations } from "../hooks/useOvertimeCalculations";

import { useOvertimeCalculationSummary } from "../hooks/useOvertimeCalculationSummary";

import type {
  OvertimeCalculationJobStatus,
  OvertimeCalculationResponse,
  OvertimeCalculationSummaryFilters,
} from "../types/overtimeCalculation.types";

import {
  errorMessage,
  jobStatuses,
} from "../utils/overtimeCalculationUtils";

// =========================================================
// COMPONENT PROPS AND CONSTANTS
// =========================================================

interface Props {
  permissions: readonly string[];
}

type CalculationTab = "calculations" | "jobs";

const MAX_DATE_DIFFERENCE = 365;
const MILLISECONDS_PER_DAY = 86_400_000;

// =========================================================
// OVERTIME CALCULATION PAGE
// =========================================================

export default function OvertimeCalculationPage({
  permissions,
}: Props) {

  // =======================================================
  // PERMISSION CHECKS
  // =======================================================

  const hasPermission = (permission: string) =>
    permissions.includes(permission);

  const canView = hasPermission("OT_CALCULATION_VIEW");

  const canJobs = hasPermission("OT_CALCULATION_JOB_VIEW");

  const global = hasPermission("OT_CALCULATION_SCOPE_ALL");

  const canBackfill =
    global && hasPermission("OT_CALCULATION_BACKFILL");

  const canRecalculate =
    global && hasPermission("OT_CALCULATION_RECALCULATE");

  const canRetry =
    global && hasPermission("OT_CALCULATION_JOB_RETRY");

  // =======================================================
  // PAGE STATE
  // =======================================================

  const [tab, setTab] =
    useState<CalculationTab>("calculations");

  const active: CalculationTab =
    canView && (!canJobs || tab === "calculations")
      ? "calculations"
      : "jobs";

  const [filters, setFilters] =
    useState<OvertimeCalculationSummaryFilters>({});

  const [pagination, setPagination] = useState({
    page: 0,
    pageSize: 25,
  });

  const [jobPagination, setJobPagination] = useState({
    page: 0,
    pageSize: 25,
  });

  const [jobStatus, setJobStatus] =
    useState<OvertimeCalculationJobStatus | undefined>();

  // =======================================================
  // DIALOG STATE
  // =======================================================

  const [id, setId] = useState<number | null>(null);

  const [row, setRow] =
    useState<OvertimeCalculationResponse | null>(null);

  const [backfill, setBackfill] = useState(false);

  // =======================================================
  // FILTER VALIDATION
  // =======================================================

  const invalidDateRange = Boolean(
    filters.fromDate &&
    filters.toDate &&
    (
      filters.fromDate > filters.toDate ||
      (
        Date.parse(filters.toDate) -
        Date.parse(filters.fromDate)
      ) / MILLISECONDS_PER_DAY > MAX_DATE_DIFFERENCE
    ),
  );

  const invalidDepartment =
    filters.departmentId !== undefined &&
    (
      !Number.isInteger(filters.departmentId) ||
      filters.departmentId <= 0
    );

  const valid = !invalidDateRange && !invalidDepartment;

  // =======================================================
  // CALCULATION QUERIES
  // =======================================================

  const calculationsEnabled =
    canView && active === "calculations" && valid;

  const list = useOvertimeCalculations(
    {
      ...filters,
      page: pagination.page,
      size: pagination.pageSize,
    },
    calculationsEnabled,
  );

  const summary = useOvertimeCalculationSummary(
    filters,
    calculationsEnabled,
  );

  // =======================================================
  // BACKGROUND JOBS QUERY
  // =======================================================

  const jobs = useOvertimeCalculationJobs(
    {
      status: jobStatus,
      page: jobPagination.page,
      size: jobPagination.pageSize,
    },
    canJobs && active === "jobs",
  );

  // =======================================================
  // RETRY MUTATION
  // =======================================================

  const queryClient = useQueryClient();

  const retry = useMutation({
    mutationFn: overtimeCalculationApi.retry,

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["overtime-calculation"],
      }),
  });

  // =======================================================
  // EVENT HANDLERS
  // =======================================================

  const handleFilterChange = (
    value: OvertimeCalculationSummaryFilters,
  ) => {
    setFilters(value);

    setPagination((previous) => ({
      ...previous,
      page: 0,
    }));
  };

  const handleJobStatusChange = (value: string) => {
    setJobStatus(
      (value || undefined) as
      OvertimeCalculationJobStatus | undefined,
    );

    setJobPagination((previous) => ({
      ...previous,
      page: 0,
    }));
  };

  const handleRetry = (jobId: number) => {
    if (!canRetry || retry.isPending) {
      return;
    }

    if (window.confirm("Retry this failed job?")) {
      retry.mutate(jobId);
    }
  };

  // =======================================================
  // ACCESS VALIDATION
  // =======================================================

  if (!canView && !canJobs) {
    return (
      <Alert severity="error">
        Access denied.
      </Alert>
    );
  }

  // =======================================================
  // PAGE LAYOUT
  // =======================================================

  return (
    <Stack spacing={2} sx={{ minWidth: 0 }}>

      {/* PAGE HEADER */}

      <Stack
        direction="row"
        spacing={2}
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >
        <Typography
          component="h1"
          variant="h5"
          sx={{
            fontWeight: 700,
          }}
        >
          Overtime Calculation
        </Typography>
        {canBackfill && (
          <Button
            variant="outlined"
            onClick={() => setBackfill(true)}
          >
            Historical backfill
          </Button>
        )}
      </Stack>

      {/* NAVIGATION TABS */}

      <Box
        sx={{
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Tabs
          value={active}
          onChange={(_, value: CalculationTab) =>
            setTab(value)
          }
        >
          {canView && (
            <Tab
              value="calculations"
              label="OT Calculations"
            />
          )}

          {canJobs && (
            <Tab
              value="jobs"
              label="Background Jobs"
            />
          )}
        </Tabs>
      </Box>

      {/* OT CALCULATIONS TAB */}

      {active === "calculations" ? (
        <>
          <OvertimeCalculationFilters
            value={filters}
            onChange={handleFilterChange}
          />

          {!valid ? (
            <Alert severity="warning">
              Check date range (maximum 366 days)
              and department ID.
            </Alert>
          ) : (
            <>
              {(list.isError || summary.isError) && (
                <Alert severity="error">
                  {errorMessage(
                    list.error ?? summary.error,
                  )}
                </Alert>
              )}

              <OvertimeCalculationSummaryCards
                data={summary.data}
              />

              <OvertimeCalculationTable
                rows={list.data?.content ?? []}
                total={list.data?.totalElements ?? 0}
                loading={
                  list.isLoading ||
                  list.isPlaceholderData
                }
                pagination={pagination}
                onPaginationChange={setPagination}
                onView={setId}
                onRecalculate={
                  canRecalculate ? setRow : undefined
                }
              />
            </>
          )}
        </>
      ) : (

        /* BACKGROUND JOBS TAB */

        <>
          <Box sx={{ width: 240, maxWidth: "100%" }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Job status"
              value={jobStatus ?? ""}
              onChange={(event) =>
                handleJobStatusChange(event.target.value)
              }
            >
              <MenuItem value="">
                All statuses
              </MenuItem>

              {jobStatuses.map((status) => (
                <MenuItem
                  key={status}
                  value={status}
                >
                  {status}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          {(jobs.isError || retry.isError) && (
            <Alert severity="error">
              {errorMessage(
                jobs.error ?? retry.error,
              )}
            </Alert>
          )}

          {retry.isSuccess && (
            <Alert severity="success">
              Retry queued.
            </Alert>
          )}

          <OvertimeCalculationJobsTable
            rows={jobs.data?.content ?? []}
            total={jobs.data?.totalElements ?? 0}
            loading={
              jobs.isLoading ||
              jobs.isPlaceholderData
            }
            pagination={jobPagination}
            onPaginationChange={setJobPagination}
            retrying={retry.isPending}
            onRetry={
              canRetry ? handleRetry : undefined
            }
          />
        </>
      )}

      {/* CALCULATION DETAILS DIALOG */}

      {canView && (
        <OvertimeCalculationDetailsDialog
          id={id}
          onClose={() => setId(null)}
        />
      )}

      {/* HISTORICAL BACKFILL DIALOG */}

      <OvertimeCalculationBackfillDialog
        open={backfill && canBackfill}
        onClose={() => setBackfill(false)}
      />

      {/* RECALCULATION DIALOG */}

      <OvertimeRecalculationDialog
        row={canRecalculate ? row : null}
        onClose={() => setRow(null)}
      />

    </Stack>
  );
}
