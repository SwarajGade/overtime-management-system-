import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../../../../services/apiClient";

import type {
    ApiResponse,
    PageResponse,
} from "../../../../types/api.types";

export interface CalculationDepartment {
    id: number;
    code: string;
    name: string;
    active: boolean;
}

// Fetch all departments for the calculation filter.
export function useCalculationDepartments(enabled = true) {
    return useQuery({
        queryKey: ["departments", "calculation-options"],

        enabled,

        queryFn: async ({ signal }) => {
            const departments: CalculationDepartment[] = [];

            let page = 0;

            while (true) {
                const response = await apiClient.get<
                    ApiResponse<PageResponse<CalculationDepartment>>
                >("/departments", {
                    signal,
                    params: {
                        page,
                        size: 100,
                        sort: "name,asc",
                    },
                });

                const result = response.data.data;

                departments.push(...result.content);

                if (
                    result.last ||
                    result.content.length === 0 ||
                    page + 1 >= result.totalPages
                ) {
                    break;
                }

                page++;
            }

            return departments;
        },

        staleTime: 5 * 60 * 1000,

        refetchOnWindowFocus: false,
    });
}