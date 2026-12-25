import { useState } from "react";
import {
  Alert,
  Button,
  Stack,
  Typography,
  Tabs,
  Tab,
  TextField,
  MenuItem,
} from "@mui/material";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useOvertimeCalculations } from "../hooks/useOvertimeCalculations";
import { useOvertimeCalculationSummary } from "../hooks/useOvertimeCalculationSummary";
import { useOvertimeCalculationJobs } from "../hooks/useOvertimeCalculationJobs";
import { overtimeCalculationApi } from "../api/overtimeCalculationApi";
import type {
  OvertimeCalculationSummaryFilters,
  OvertimeCalculationResponse,
  OvertimeCalculationJobStatus,
} from "../types/overtimeCalculation.types";
import { errorMessage, jobStatuses } from "../utils/overtimeCalculationUtils";
import OvertimeCalculationFilters from "../components/OvertimeCalculationFilters";
import OvertimeCalculationSummaryCards from "../components/OvertimeCalculationSummaryCards";
import OvertimeCalculationTable from "../components/OvertimeCalculationTable";
import OvertimeCalculationDetailsDialog from "../components/OvertimeCalculationDetailsDialog";
import OvertimeCalculationJobsTable from "../components/OvertimeCalculationJobsTable";
import OvertimeCalculationBackfillDialog from "../components/OvertimeCalculationBackfillDialog";
import OvertimeRecalculationDialog from "../components/OvertimeRecalculationDialog";
// Pass effective permission codes from the existing authenticated-user context.
export default function OvertimeCalculationPage({
  permissions,
}: {
  permissions: readonly string[];
}) {
  const has = (p: string) => permissions.includes(p);
  const canView = has("OT_CALCULATION_VIEW");
  const canJobs = has("OT_CALCULATION_JOB_VIEW");
  const global = has("OT_CALCULATION_SCOPE_ALL");
  const [tab, setTab] = useState("calculations");
  const active =
    canView && (!canJobs || tab === "calculations") ? "calculations" : "jobs";
  const [filters, setFilters] = useState<OvertimeCalculationSummaryFilters>({});
  const [pagination, setPagination] = useState({ page: 0, pageSize: 25 });
  const [jobPagination, setJobPagination] = useState({ page: 0, pageSize: 25 });
  const [jobStatus, setJobStatus] = useState<
    OvertimeCalculationJobStatus | undefined
  >();
  const [id, setId] = useState<number | null>(null);
  const [row, setRow] = useState<OvertimeCalculationResponse | null>(null);
  const [backfill, setBackfill] = useState(false);
  const valid =
    !(
      filters.fromDate &&
      filters.toDate &&
      (filters.fromDate > filters.toDate ||
        (Date.parse(filters.toDate) - Date.parse(filters.fromDate)) / 86400000 >
          365)
    ) &&
    (filters.departmentId === undefined ||
      (Number.isInteger(filters.departmentId) && filters.departmentId > 0));
  const list = useOvertimeCalculations(
    { ...filters, page: pagination.page, size: pagination.pageSize },
    canView && active === "calculations" && valid,
  );
  const summary = useOvertimeCalculationSummary(
    filters,
    canView && active === "calculations" && valid,
  );
  const jobs = useOvertimeCalculationJobs(
    {
      status: jobStatus,
      page: jobPagination.page,
      size: jobPagination.pageSize,
    },
    canJobs && active === "jobs",
  );
  const qc = useQueryClient();
  const retry = useMutation({
    mutationFn: overtimeCalculationApi.retry,
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["overtime-calculation"] }),
  });
  if (!canView && !canJobs)
    return <Alert severity="error">Access denied.</Alert>;
  return (
    <Stack spacing={2}>
      <Stack
        direction="row"
        sx={{
          justifyContent: "space-between",
        }}
      >
        <Typography variant="h5">Overtime Calculation</Typography>
        {global && has("OT_CALCULATION_BACKFILL") && (
          <Button variant="outlined" onClick={() => setBackfill(true)}>
            Historical backfill
          </Button>
        )}
      </Stack>
      <Tabs value={active} onChange={(_, v) => setTab(v)}>
        {canView && <Tab value="calculations" label="OT Calculations" />}
        {canJobs && <Tab value="jobs" label="Background Jobs" />}
      </Tabs>
      {active === "calculations" ? (
        <>
          <OvertimeCalculationFilters
            value={filters}
            onChange={(v) => {
              setFilters(v);
              setPagination((p) => ({ ...p, page: 0 }));
            }}
          />
          {!valid ? (
            <Alert severity="warning">
              Check date range (maximum 366 days) and department ID.
            </Alert>
          ) : (
            <>
              {(list.isError || summary.isError) && (
                <Alert severity="error">
                  {errorMessage(list.error ?? summary.error)}
                </Alert>
              )}
              <OvertimeCalculationSummaryCards data={summary.data} />
              <OvertimeCalculationTable
                rows={list.data?.content ?? []}
                total={list.data?.totalElements ?? 0}
                loading={list.isLoading || list.isPlaceholderData}
                pagination={pagination}
                onPaginationChange={setPagination}
                onView={setId}
                onRecalculate={
                  global && has("OT_CALCULATION_RECALCULATE")
                    ? setRow
                    : undefined
                }
              />
            </>
          )}
        </>
      ) : (
        <>
          <TextField
            select
            size="small"
            label="Job status"
            value={jobStatus ?? ""}
            onChange={(e) => {
              setJobStatus(
                (e.target.value || undefined) as
                  OvertimeCalculationJobStatus | undefined,
              );
              setJobPagination((p) => ({ ...p, page: 0 }));
            }}
          >
            <MenuItem value="">All</MenuItem>
            {jobStatuses.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
          {(jobs.isError || retry.isError) && (
            <Alert severity="error">
              {errorMessage(jobs.error ?? retry.error)}
            </Alert>
          )}
          {retry.isSuccess && <Alert severity="success">Retry queued.</Alert>}
          <OvertimeCalculationJobsTable
            rows={jobs.data?.content ?? []}
            total={jobs.data?.totalElements ?? 0}
            loading={jobs.isLoading || jobs.isPlaceholderData}
            pagination={jobPagination}
            onPaginationChange={setJobPagination}
            retrying={retry.isPending}
            onRetry={
              global && has("OT_CALCULATION_JOB_RETRY")
                ? (id) => {
                    if (window.confirm("Retry this failed job?"))
                      retry.mutate(id);
                  }
                : undefined
            }
          />
        </>
      )}
      {canView && (
        <OvertimeCalculationDetailsDialog id={id} onClose={() => setId(null)} />
      )}
      <OvertimeCalculationBackfillDialog
        open={backfill && global && has("OT_CALCULATION_BACKFILL")}
        onClose={() => setBackfill(false)}
      />
      <OvertimeRecalculationDialog
        row={global && has("OT_CALCULATION_RECALCULATE") ? row : null}
        onClose={() => setRow(null)}
      />
    </Stack>
  );
}
