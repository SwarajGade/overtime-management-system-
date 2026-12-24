
import { apiClient } from "../../services/apiClient";

import type {
  ApiResponse,
  PageResponse,
} from "../../types/api.types";

const PAGE_SIZE = 100;
const MAX_PAGES = 200;

export const statuses = {
  DRAFT: "Draft",
  PENDING_PRODUCTION_APPROVAL: "Pending production approval",
  PRODUCTION_REJECTED: "Rejected by production",
  PENDING_GENERAL_MANAGER_APPROVAL: "Pending general manager approval",
  GENERAL_MANAGER_REJECTED: "Rejected by general manager",
  PENDING_MANAGEMENT_APPROVAL: "Pending final approval",
  MANAGEMENT_REJECTED: "Rejected by management",
  APPROVED: "Approved",
};
export interface OvertimeItem {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  otStartAt: string;
  otEndAt: string;
  otMinutes: number;
  reason: string | null;
}

export interface OvertimeRequest {
  id: number;
  supervisorName: string;
  departmentId: number;
  departmentName: string;
  workDate: string;
  backdateReason: string | null;
  status: keyof typeof statuses;
  totalEmployees: number;
  totalOvertimeMinutes: number;
  employees: OvertimeItem[];
}

export interface AssignedEmployee {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentId: number;
  departmentName: string;
  designation: string;
  shiftEndTime: string;
  overtimeGraceMinutes: number;
  active: boolean;
}

/**
 * Executes a GET request and extracts the actual
 * response data from the standard API response wrapper.
 */
export async function readApi<T>(
  path: string,
  signal: AbortSignal,
  params?: Record<string, unknown>,
): Promise<T> {

  const response = await apiClient.get<ApiResponse<T>>(
    path,
    {
      signal,
      params,
    },
  );

  return response.data.data;
}
/**
 * Retrieves all available records from a paginated API.
 *
 * Stops when:
 * - The API returns an empty page.
 * - The API identifies the final page.
 * - The total page count is reached.
 * - The request is cancelled.
 * - The pagination safety limit is exceeded.
 */
export async function readPages<T>(
  path: string,
  signal: AbortSignal,
  params: Record<string, unknown> = {},
): Promise<T[]> {

  const results: T[] = [];

  let previousPageSignature: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {

    signal.throwIfAborted();

    const result = await readApi<PageResponse<T>>(
      path,
      signal,
      {
        ...params,
        page,
        size: PAGE_SIZE,
        sort: "id,asc",
      },
    );

    if (!result || !Array.isArray(result.content)) {
      throw new Error(
        `Invalid pagination response from ${path}.`,
      );
    }

    const content = result.content;

    if (content.length === 0) {
      return results;
    }

    const currentPageSignature = JSON.stringify(content);

    if (currentPageSignature === previousPageSignature) {
      throw new Error(
        `Repeated pagination response from ${path}. ` +
        `The server returned identical records for consecutive pages.`,
      );
    }

    previousPageSignature = currentPageSignature;

    results.push(...content);


    if (result.last === true) {
      return results;
    }


    if (
      typeof result.totalPages === "number" &&
      Number.isInteger(result.totalPages) &&
      result.totalPages > 0 &&
      page + 1 >= result.totalPages
    ) {
      return results;
    }
  }

  throw new Error(
    `Pagination limit exceeded for ${path}. ` +
    `Maximum allowed pages: ${MAX_PAGES}. ` +
    "Please verify the backend pagination configuration.",
  );
}
