import { useState } from "react";

import dayjs from "dayjs";

import {
  Alert,
  Box,
  Button,
  LinearProgress,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";

import CalendarMonthOutlinedIcon from
  "@mui/icons-material/CalendarMonthOutlined";

import CheckCircleOutlineIcon from
  "@mui/icons-material/CheckCircleOutlined";

import AccessTimeOutlinedIcon from
  "@mui/icons-material/AccessTimeOutlined";

import EventBusyOutlinedIcon from
  "@mui/icons-material/EventBusyOutlined";

import WarningAmberOutlinedIcon from
  "@mui/icons-material/WarningAmberOutlined";

import RefreshOutlinedIcon from
  "@mui/icons-material/RefreshOutlined";

import FileDownloadOutlinedIcon from
  "@mui/icons-material/FileDownloadOutlined";

import type {
  GridPaginationModel,
} from "@mui/x-data-grid";

import { useAccess } from "../../auth/hooks/useAccess";

import AttendanceSummaryCard from
  "../components/AttendanceSummaryCard";

import AttendanceFilters, {
  type DepartmentOption,
} from "../components/AttendanceFilters";

import AttendanceTable from
  "../components/AttendanceTable";

import AttendanceDetailsDialog from
  "../components/AttendanceDetailsDialog";

import AttendanceVerificationTab from
  "../components/AttendanceVerificationTab";

import AttendanceReportsTab from
  "../components/AttendanceReportsTab";

import {
  useEmployeeAttendance,
  useAttendanceSummary,
  useAttendanceExport,
} from "../hooks/useEmployeeAttendance";

import {
  downloadAttendanceFile,
} from "../utils/attendanceUtils";

import type {
  AttendanceFilters as Filters,
  EmployeeAttendanceStatus,
} from "../types/attendanceTypes";

import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../../../services/apiClient";

import type {
  ApiResponse,
  PageResponse,
} from "../../../types/api.types";

type AttendanceTab =
  | "records"
  | "verification"
  | "reports";

function defaultFilters(): Filters {
  return {
    fromDate: dayjs().startOf("month").format("YYYY-MM-DD"),
    toDate: dayjs().format("YYYY-MM-DD"),
  };
}

export default function EmployeeAttendancePage() {
  const access = useAccess();

  const permissions = access.data?.permissions ?? [];

  const canView = permissions.includes(
    "EMPLOYEE_ATTENDANCE_VIEW",
  );

  const canExport = permissions.includes(
    "EMPLOYEE_ATTENDANCE_EXPORT",
  );

  const canImport = permissions.includes(
    "ATTENDANCE_VERIFICATION_UPDATE",
  );

  const canViewVerification =
    canImport ||
    permissions.includes("ATTENDANCE_VERIFICATION_VIEW");

  // Fetch department master data for attendance filters.
  const departmentsQuery = useQuery({
    queryKey: ["departments", "attendance-options"],

    queryFn: async ({ signal }): Promise<DepartmentOption[]> => {
      const departments: DepartmentOption[] = [];
      let page = 0;

      while (true) {
        const response = await apiClient.get<
          ApiResponse<PageResponse<DepartmentOption>>
        >("/departments", {
          signal,
          params: {
            page,
            size: 100,
            sort: "id,asc",
          },
        });

        const result = response.data.data;

        departments.push(...result.content);

        if (
          result.content.length === 0 ||
          departments.length >= result.totalElements
        ) {
          break;
        }

        page++;
      }

      return departments.sort((first, second) =>
        first.name.localeCompare(second.name, undefined, {
          numeric: true,
        }),
      );
    },

    enabled: canView || canExport,

    staleTime: 5 * 60 * 1000,
  });

  // Department options for records and reports.
  const departments = departmentsQuery.data ?? [];

  const availableTabs: AttendanceTab[] = [];

  if (canView) availableTabs.push("records");
  if (canViewVerification) availableTabs.push("verification");
  if (canExport) availableTabs.push("reports");

  const [selectedTab, setSelectedTab] =
    useState<AttendanceTab>("records");

  const activeTab = availableTabs.includes(selectedTab)
    ? selectedTab
    : availableTabs[0];

  const [filters, setFilters] =
    useState<Filters>(defaultFilters);

  const [pagination, setPagination] =
    useState<GridPaginationModel>({
      page: 0,
      pageSize: 25,
    });

  const [selectedAttendanceId, setSelectedAttendanceId] =
    useState<number | null>(null);

  const invalidDateRange = Boolean(
    filters.fromDate &&
    filters.toDate &&
    filters.fromDate > filters.toDate,
  );

  const recordsEnabled =
    canView &&
    activeTab === "records" &&
    !invalidDateRange;

  const recordsQuery = useEmployeeAttendance(
    {
      ...filters,
      page: pagination.page,
      size: pagination.pageSize,
    },
    recordsEnabled,
  );

  const summaryQuery = useAttendanceSummary(
    filters,
    recordsEnabled,
  );

  const exportMutation = useAttendanceExport();

  const summary = summaryQuery.data;

  function updateFilters(nextFilters: Filters) {
    setFilters(nextFilters);

    setPagination((previous) => ({
      ...previous,
      page: 0,
    }));
  }

  function resetFilters() {
    updateFilters(defaultFilters());
  }

  function selectStatus(
    status?: EmployeeAttendanceStatus,
  ) {
    updateFilters({
      ...filters,
      status,
    });
  }

  async function handleExport() {
    if (!canExport || invalidDateRange) return;

    try {
      const blob =
        await exportMutation.mutateAsync(filters);

      downloadAttendanceFile(blob);
    } catch {
      // Error is displayed below.
    }
  }

  function refreshRecords() {
    if (!recordsEnabled) return;

    void recordsQuery.refetch();
    void summaryQuery.refetch();
  }

  const summaryCards = [
    {
      title: "Total Records",
      value: summary?.totalRecords ?? 0,
      icon: <CalendarMonthOutlinedIcon />,
      color: "#475569",
      status: undefined,
    },
    {
      title: "Complete Punches",
      value: summary?.completePunches ?? 0,
      icon: <CheckCircleOutlineIcon />,
      color: "#16a34a",
      status: "COMPLETE" as const,
    },
    {
      title: "Missing Punches",
      value: summary?.missingPunches ?? 0,
      icon: <AccessTimeOutlinedIcon />,
      color: "#d97706",
      status: "MISSING_PUNCH" as const,
    },
    {
      title: "No Punches",
      value: summary?.noPunches ?? 0,
      icon: <EventBusyOutlinedIcon />,
      color: "#dc2626",
      status: "NO_PUNCH" as const,
    },
    {
      title: "Review Required",
      value: summary?.reviewRequired ?? 0,
      icon: <WarningAmberOutlinedIcon />,
      color: "#9333ea",
      status: "REVIEW_REQUIRED" as const,
    },
  ];

  if (availableTabs.length === 0) {
    return (
      <Alert severity="error">
        You do not have access to Employee Attendance.
      </Alert>
    );
  }

  return (
    <Stack spacing={3}>
      {/* Page heading */}

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Typography
            component="h1"
            variant="h5"
            sx={{ fontWeight: 700 }}
          >
            Employee Attendance
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            View attendance records, verify reports and
            export employee attendance information.
          </Typography>
        </Box>

        {activeTab === "records" && (
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<RefreshOutlinedIcon />}
              disabled={!recordsEnabled}
              onClick={refreshRecords}
            >
              Refresh
            </Button>

            {canExport && (
              <Button
                variant="contained"
                startIcon={<FileDownloadOutlinedIcon />}
                disabled={
                  exportMutation.isPending ||
                  invalidDateRange
                }
                onClick={() => void handleExport()}
              >
                Export
              </Button>
            )}
          </Stack>
        )}
      </Box>

      {/* Permission-based tab navigation */}

      <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tabs
          value={activeTab}
          onChange={(_, value: AttendanceTab) =>
            setSelectedTab(value)
          }
          variant="scrollable"
          scrollButtons="auto"
        >
          {canView && (
            <Tab
              value="records"
              label="Attendance Records"
            />
          )}

          {canViewVerification && (
            <Tab
              value="verification"
              label="Attendance Verification"
            />
          )}

          {canExport && (
            <Tab value="reports" label="Reports" />
          )}
        </Tabs>
      </Box>

      {/* Attendance records */}

      {activeTab === "records" && canView && (
        <Stack spacing={3}>
          {summaryQuery.isFetching && <LinearProgress />}

          {summaryQuery.isError && (
            <Alert severity="error">
              Unable to retrieve attendance summary.
            </Alert>
          )}

          {/* Clickable dashboard cards */}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, 1fr)",
                md: "repeat(3, 1fr)",
                xl: "repeat(5, 1fr)",
              },
              gap: 2,
            }}
          >
            {summaryCards.map((card) => (
              <AttendanceSummaryCard
                key={card.title}
                title={card.title}
                value={card.value}
                icon={card.icon}
                color={card.color}
                selected={filters.status === card.status}
                onClick={() => selectStatus(card.status)}
              />
            ))}
          </Box>

          {/* Department loading error */}
          {departmentsQuery.isError && (
            <Alert severity="warning">
              Unable to retrieve departments.
            </Alert>
          )}
          {/* Search and filters */}

          <AttendanceFilters
            filters={filters}
            departments={departments}
            onChange={updateFilters}
            onReset={resetFilters}
          />

          {invalidDateRange && (
            <Alert severity="warning">
              From date cannot be later than to date.
            </Alert>
          )}

          {recordsQuery.isError && (
            <Alert severity="error">
              Unable to retrieve attendance records.
            </Alert>
          )}

          {exportMutation.isError && (
            <Alert severity="error">
              Unable to export attendance records.
            </Alert>
          )}

          {/* Paginated attendance table */}

          <AttendanceTable
            rows={
              invalidDateRange
                ? []
                : recordsQuery.data?.content ?? []
            }
            totalRows={
              invalidDateRange
                ? 0
                : recordsQuery.data?.totalElements ?? 0
            }
            loading={recordsQuery.isFetching}
            pagination={pagination}
            onPaginationChange={setPagination}
            onView={setSelectedAttendanceId}
          />
        </Stack>
      )}

      {/* Attendance verification */}

      {activeTab === "verification" &&
        canViewVerification && (
          <AttendanceVerificationTab
            canImport={canImport}
          />
        )}

      {/* Attendance reports */}

      {activeTab === "reports" && canExport && (
        <AttendanceReportsTab
          filters={filters}
          departments={departments}
          canExport={canExport}
          onFiltersChange={updateFilters}
          onReset={resetFilters}
        />
      )}

      {/* Individual attendance details */}

      {canView && (
        <AttendanceDetailsDialog
          attendanceId={selectedAttendanceId}
          open={selectedAttendanceId !== null}
          onClose={() => setSelectedAttendanceId(null)}
        />
      )}
    </Stack>
  );
}