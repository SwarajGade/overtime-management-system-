import { apiClient } from "../../../services/apiClient";

import type {
  AttendanceApiResponse,
  AttendanceFilters,
  AttendanceImportResult,
  AttendancePage,
  AttendancePageRequest,
  AttendancePreview,
  AttendanceSummary,
  EmployeeAttendance,
  UpdateEmployeeAttendanceRequest,
} from "../types/attendanceTypes";

const BASE_URL = "/attendance";

export const attendanceApi = {
  // Retrieve paginated attendance records.
  async getAttendance(
    params: AttendancePageRequest,
  ): Promise<AttendancePage> {
    const response = await apiClient.get<
      AttendanceApiResponse<AttendancePage>
    >(BASE_URL, { params });

    return response.data.data;
  },

  // Retrieve summary counts for dashboard cards.
  async getSummary(
    filters: AttendanceFilters,
  ): Promise<AttendanceSummary> {
    const { status: _status, ...params } = filters;

    const response = await apiClient.get<
      AttendanceApiResponse<AttendanceSummary>
    >(`${BASE_URL}/summary`, { params });

    return response.data.data;
  },

  // Retrieve individual attendance details.
  async getById(id: number): Promise<EmployeeAttendance> {
    const response = await apiClient.get<
      AttendanceApiResponse<EmployeeAttendance>
    >(`${BASE_URL}/${id}`);

    return response.data.data;
  },

  // Export filtered records.
  async exportAttendance(
    params: AttendanceFilters,
  ): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      `${BASE_URL}/export`,
      {
        params,
        responseType: "blob",
      },
    );

    return response.data;
  },

  // Preview an uploaded attendance report.
  async previewImport(
    file: File,
    page = 0,
  ): Promise<AttendancePreview> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await apiClient.post<
      AttendanceApiResponse<AttendancePreview>
    >(`${BASE_URL}/import/preview`, formData, {
      params: { page },
    });

    return response.data.data;
  },

  // Confirm and save attendance records.
  async confirmImport(
    file: File,
  ): Promise<AttendanceImportResult> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await apiClient.post<
      AttendanceApiResponse<AttendanceImportResult>
    >(`${BASE_URL}/import/confirm`, formData);

    return response.data.data;
  },


// =========================================================
  // UPDATE EMPLOYEE ATTENDANCE
  // =========================================================

  /**
   * Update check-in and check-out times of an existing
   * employee attendance record.
   */
  async updateEmployeeAttendance(
    id: number,
    request: UpdateEmployeeAttendanceRequest,
  ): Promise<EmployeeAttendance> {
    const response = await apiClient.patch<
      AttendanceApiResponse<EmployeeAttendance>
    >(`${BASE_URL}/${id}`, request);

    return response.data.data;
  },
};