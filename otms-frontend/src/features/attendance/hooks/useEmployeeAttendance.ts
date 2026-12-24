import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { attendanceApi } from "../api/AttendanceApi";

import type {
  AttendanceFilters,
  AttendancePageRequest,
  UpdateEmployeeAttendanceRequest,
} from "../types/attendanceTypes";

export const attendanceKeys = {
  all: ["employee-attendance"] as const,

  records: (params: AttendancePageRequest) =>
    ["employee-attendance", "records", params] as const,

  summary: (filters: AttendanceFilters) =>
    ["employee-attendance", "summary", filters] as const,

  details: (id: number | null) =>
    ["employee-attendance", "details", id] as const,
};

// Paginated attendance records.
export function useEmployeeAttendance(
  params: AttendancePageRequest,
  enabled = true,
) {
  return useQuery({
    queryKey: attendanceKeys.records(params),
    queryFn: () => attendanceApi.getAttendance(params),
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 30_000,
  });
}

// Attendance dashboard summary.
export function useAttendanceSummary(
  filters: AttendanceFilters,
  enabled = true,
) {
  const { status: _status, ...summaryFilters } = filters;

  return useQuery({
    queryKey: attendanceKeys.summary(summaryFilters),
    queryFn: () => attendanceApi.getSummary(summaryFilters),
    enabled,
    staleTime: 30_000,
  });
}

// Individual attendance details.
export function useAttendanceDetails(
  id: number | null,
  enabled = true,
) {
  return useQuery({
    queryKey: attendanceKeys.details(id),
    queryFn: () => attendanceApi.getById(id!),
    enabled: enabled && id !== null,
  });
}

// Export attendance records.
export function useAttendanceExport() {
  return useMutation({
    mutationFn: attendanceApi.exportAttendance,
  });
}

// Preview uploaded attendance file.
export function useAttendancePreview() {
  return useMutation({
    mutationFn: ({
      file,
      page,
    }: {
      file: File;
      page: number;
    }) => attendanceApi.previewImport(file, page),
  });
}

// Confirm attendance import and refresh existing records.
export function useAttendanceImport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: attendanceApi.confirmImport,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: attendanceKeys.all,
      });
    },
  });
}
  /**
 * Update employee attendance punches.
 */
  export function useUpdateEmployeeAttendance() {
    const queryClient = useQueryClient();

    return useMutation({
      mutationFn: ({
        id,
        request,
      }: {
        id: number;
        request: UpdateEmployeeAttendanceRequest;
      }) =>
        attendanceApi.updateEmployeeAttendance(id, request),

      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ["employee-attendance"],
          }),

          queryClient.invalidateQueries({
            queryKey: ["employee-attendance-summary"],
          }),

          queryClient.invalidateQueries({
            queryKey: ["employee-attendance-details"],
          }),
        ]);
      },
    });
}