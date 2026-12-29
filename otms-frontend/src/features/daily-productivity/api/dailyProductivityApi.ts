import { apiClient } from "../../../services/apiClient";

import type {
    ApiResponse,
} from "../../../types/api.types";

import type {
    CellMainKariger,
    DailyProductivityRow,
} from "../types/dailyProductivity.types";

export const dailyProductivityApi = {
    async getMainKarigers(
        departmentId: number,
        signal?: AbortSignal,
    ): Promise<CellMainKariger[]> {
        const response = await apiClient.get<
            ApiResponse<CellMainKariger[]>
        >("/employees/main-karigers", {
            params: {
                departmentId,
            },
            signal,
        });

        return response.data.data;
    },

    async getWorkforceSummary(
        departmentId: number,
        fromDate: string,
        toDate: string,
        signal?: AbortSignal,
    ): Promise<DailyProductivityRow[]> {
        const response = await apiClient.get<
            ApiResponse<DailyProductivityRow[]>
        >("/daily-productivity/workforce", {
            params: {
                departmentId,
                fromDate,
                toDate,
            },
            signal,
        });

        return response.data.data;
    },
};