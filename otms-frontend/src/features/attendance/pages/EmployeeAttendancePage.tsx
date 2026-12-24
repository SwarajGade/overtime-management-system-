import dayjs from "dayjs";
import { useState } from "react";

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

import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import EventBusyOutlinedIcon from "@mui/icons-material/EventBusyOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";

import type {
  GridPaginationModel,
} from "@mui/x-data-grid";

import { useQuery } from "@tanstack/react-query";

import { useAccess } from "../../auth/hooks/useAccess";

import AttendanceSummaryCard from "../components/AttendanceSummaryCard";

import AttendanceFilters, {
  type DepartmentOption,
} from "../components/AttendanceFilters";

import AttendanceDetailsDialog from "../components/AttendanceDetailsDialog";
import AttendanceReportsTab from "../components/AttendanceReportsTab";
import AttendanceTable from "../components/AttendanceTable";
import AttendanceVerificationTab from "../components/AttendanceVerificationTab";

import {
  useAttendanceExport,
  useAttendanceSummary,
  useEmployeeAttendance,
} from "../hooks/useEmployeeAttendance";

import {
  downloadAttendanceFile,
} from "../utils/attendanceUtils";

import type {
  EmployeeAttendanceStatus,
  AttendanceFilters as Filters,
} from "../types/attendanceTypes";

import { apiClient } from "../../../services/apiClient";

import type {
  ApiResponse,
  PageResponse,
} from "../../../types/api.types";

// =========================================================
// ATTENDANCE TAB TYPES
// =========================================================

type AttendanceTab =
  | "records"
  | "verification"
  | "reports";

// =========================================================
// DEFAULT ATTENDANCE FILTERS
// =========================================================

/**
 * Returns the current month's default attendance filters.
 */
function defaultFilters(): Filters {
  return {
    fromDate: dayjs()
      .startOf("month")
      .format("YYYY-MM-DD"),

    toDate: dayjs().format("YYYY-MM-DD"),
  };
}

// =========================================================
// EMPLOYEE ATTENDANCE PAGE
// =========================================================

export default function EmployeeAttendancePage() {

  // =======================================================
  // USER ACCESS AND PERMISSIONS
  // =======================================================

  const access = useAccess();

  const permissions = access.data?.permissions ?? [];

  // View employee attendance records.
  const canView = permissions.includes(
    "EMPLOYEE_ATTENDANCE_VIEW",
  );

  // Update employee check-in and check-out timings.
  const canUpdateAttendance = permissions.includes(
    "EMPLOYEE_ATTENDANCE_UPDATE",
  );

  // Export employee attendance records.
  const canExport = permissions.includes(
    "EMPLOYEE_ATTENDANCE_EXPORT",
  );

  // Import employee attendance reports.
  const canImport = permissions.includes(
    "ATTENDANCE_VERIFICATION_UPDATE",
  );

  // Access attendance verification.
  const canViewVerification =
    canImport ||
    permissions.includes(
      "ATTENDANCE_VERIFICATION_VIEW",
    );

  // =======================================================
  // DEPARTMENT MASTER DATA
  // =======================================================

  /**
   * Retrieve department master data for attendance filters.
   */
  const departmentsQuery = useQuery({
    queryKey: [
      "departments",
      "attendance-options",
    ],

    queryFn: async ({
      signal,
    }): Promise<DepartmentOption[]> => {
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
        first.name.localeCompare(
          second.name,
          undefined,
          {
            numeric: true,
          },
        ),
      );
    },

    enabled: canView || canExport,

    staleTime: 5 * 60 * 1000,
  });

  const departments =
    departmentsQuery.data ?? [];

  // =======================================================
  // PERMISSION-BASED TAB CONFIGURATION
  // =======================================================

  const availableTabs: AttendanceTab[] = [];

  if (canView) {
    availableTabs.push("records");
  }

  if (canViewVerification) {
    availableTabs.push("verification");
  }

  if (canExport) {
    availableTabs.push("reports");
  }

  const [selectedTab, setSelectedTab] =
    useState<AttendanceTab>("records");

  const activeTab = availableTabs.includes(
    selectedTab,
  )
    ? selectedTab
    : availableTabs[0];

  // =======================================================
  // ATTENDANCE FILTER STATE
  // =======================================================

  const [filters, setFilters] =
    useState<Filters>(defaultFilters);

  // =======================================================
  // TABLE PAGINATION STATE
  // =======================================================

  const [pagination, setPagination] =
    useState<GridPaginationModel>({
      page: 0,
      pageSize: 25,
    });

  // =======================================================
  // ATTENDANCE DETAILS STATE
  // =======================================================

  const [
    selectedAttendanceId,
    setSelectedAttendanceId,
  ] = useState<number | null>(null);

  // =======================================================
  // DATE RANGE VALIDATION
  // =======================================================

  const invalidDateRange = Boolean(
    filters.fromDate &&
      filters.toDate &&
      filters.fromDate > filters.toDate,
  );

  // =======================================================
  // ATTENDANCE QUERIES
  // =======================================================

  const recordsEnabled =
    canView &&
    activeTab === "records" &&
    !invalidDateRange;

  /**
   * Retrieve paginated employee attendance records.
   */
  const recordsQuery = useEmployeeAttendance(
    {
      ...filters,
      page: pagination.page,
      size: pagination.pageSize,
    },
    recordsEnabled,
  );

  /**
   * Retrieve attendance summary statistics.
   */
  const summaryQuery = useAttendanceSummary(
    filters,
    recordsEnabled,
  );

  /**
   * Export attendance records.
   */
  const exportMutation = useAttendanceExport();

  const summary = summaryQuery.data;

  // =======================================================
  // FILTER HANDLERS
  // =======================================================

  /**
   * Update attendance filters and reset pagination.
   */
  function updateFilters(nextFilters: Filters) {
    setFilters(nextFilters);

    setPagination((previous) => ({
      ...previous,
      page: 0,
    }));
  }

  /**
   * Reset attendance filters to the current month.
   */
  function resetFilters() {
    updateFilters(defaultFilters());
  }

  /**
   * Filter attendance records using a summary card.
   */
  function selectStatus(
    status?: EmployeeAttendanceStatus,
  ) {
    updateFilters({
      ...filters,
      status,
    });
  }

  // =======================================================
  // ATTENDANCE EXPORT HANDLER
  // =======================================================

  /**
   * Download filtered attendance records as an Excel file.
   */
  async function handleExport() {
    if (invalidDateRange || !canExport) {
      return;
    }

    try {
      const blob =
        await exportMutation.mutateAsync(filters);

      downloadAttendanceFile(blob);
    } catch {
      // Export errors are displayed in the page.
    }
  }

  // =======================================================
  // REFRESH ATTENDANCE RECORDS
  // =======================================================

  /**
   * Refresh attendance records and summary statistics.
   */
  function refreshRecords() {
    if (!recordsEnabled) {
      return;
    }

    void recordsQuery.refetch();
    void summaryQuery.refetch();
  }

  // =======================================================
  // ATTENDANCE SUMMARY CARDS
  // =======================================================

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

  // =======================================================
  // ACCESS LOADING STATE
  // =======================================================

  if (access.isLoading) {
    return <LinearProgress />;
  }

  // =======================================================
  // ACCESS ERROR STATE
  // =======================================================

  if (access.isError) {
    return (
      <Alert severity="error">
        Unable to retrieve user access permissions.
      </Alert>
    );
  }

  // =======================================================
  // ACCESS DENIED STATE
  // =======================================================

  if (availableTabs.length === 0) {
    return (
      <Alert severity="error">
        You do not have access to Employee Attendance.
      </Alert>
    );
  }

  // =======================================================
  // RENDER EMPLOYEE ATTENDANCE PAGE
  // =======================================================

  return (
    <Stack spacing={3}>

      {/* =================================================
          PAGE HEADER
          ================================================= */}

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
            sx={{
              fontWeight: 700,
            }}
          >
            Employee Attendance
          </Typography>

          <Typography
            variant="body2"
            sx={{
              color: "text.secondary",
            }}
          >
            View attendance records, verify reports
            and export employee attendance information.
          </Typography>
        </Box>

        {/* ===============================================
            PAGE ACTIONS
            =============================================== */}

        {activeTab === "records" && (
          <Stack
            direction="row"
            spacing={1}
          >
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
                startIcon={
                  <FileDownloadOutlinedIcon />
                }
                disabled={
                  exportMutation.isPending ||
                  invalidDateRange
                }
                onClick={() => void handleExport()}
              >
                {exportMutation.isPending
                  ? "Exporting..."
                  : "Export"}
              </Button>
            )}
          </Stack>
        )}
      </Box>

      {/* =================================================
          PERMISSION-BASED TAB NAVIGATION
          ================================================= */}

      <Box
        sx={{
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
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
            <Tab
              value="reports"
              label="Reports"
            />
          )}
        </Tabs>
      </Box>

      {/* =================================================
          ATTENDANCE RECORDS TAB
          ================================================= */}

      {activeTab === "records" && canView && (
        <Stack spacing={3}>

          {/* Summary loading state */}

          {summaryQuery.isFetching && (
            <LinearProgress />
          )}

          {/* Summary error state */}

          {summaryQuery.isError && (
            <Alert severity="error">
              Unable to retrieve attendance summary.
            </Alert>
          )}

          {/* =============================================
              ATTENDANCE SUMMARY CARDS
              ============================================= */}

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
                selected={
                  filters.status === card.status
                }
                onClick={() =>
                  selectStatus(card.status)
                }
              />
            ))}
          </Box>

          {/* =============================================
              DEPARTMENT LOADING ERROR
              ============================================= */}

          {departmentsQuery.isError && (
            <Alert severity="warning">
              Unable to retrieve departments.
            </Alert>
          )}

          {/* =============================================
              ATTENDANCE FILTERS
              ============================================= */}

          <AttendanceFilters
            filters={filters}
            departments={departments}
            onChange={updateFilters}
            onReset={resetFilters}
          />

          {/* Invalid date range */}

          {invalidDateRange && (
            <Alert severity="warning">
              From date cannot be later than to date.
            </Alert>
          )}

          {/* Attendance records error */}

          {recordsQuery.isError && (
            <Alert severity="error">
              Unable to retrieve attendance records.
            </Alert>
          )}

          {/* Attendance export error */}

          {exportMutation.isError && (
            <Alert severity="error">
              Unable to export attendance records.
            </Alert>
          )}

          {/* =============================================
              ATTENDANCE TABLE
              ============================================= */}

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

            // Permission-based attendance editing.
            canUpdateAttendance={canUpdateAttendance}
          />
        </Stack>
      )}

      {/* =================================================
          ATTENDANCE VERIFICATION TAB
          ================================================= */}

      {activeTab === "verification" &&
        canViewVerification && (
          <AttendanceVerificationTab
            canImport={canImport}
          />
        )}

      {/* =================================================
          ATTENDANCE REPORTS TAB
          ================================================= */}

      {activeTab === "reports" && canExport && (
        <AttendanceReportsTab
          filters={filters}
          departments={departments}
          canExport={canExport}
          onFiltersChange={updateFilters}
          onReset={resetFilters}
        />
      )}

      {/* =================================================
          ATTENDANCE DETAILS DIALOG
          ================================================= */}

      {canView && (
        <AttendanceDetailsDialog
          attendanceId={selectedAttendanceId}
          open={selectedAttendanceId !== null}
          onClose={() =>
            setSelectedAttendanceId(null)
          }
        />
      )}
    </Stack>
  );
}