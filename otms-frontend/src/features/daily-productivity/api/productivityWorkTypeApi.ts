import { apiClient } from "../../../services/apiClient";

import type {
    ApiResponse,
} from "../../../types/api.types";

import type {
    ProductivityWorkType,
    CreateProductivityWorkTypeRequest,
    UpdateProductivityWorkTypeRequest,
} from "../types/productivityWorkType.types";

const BASE_URL = "/daily-productivity/work-types";

export const productivityWorkTypeApi = {
    async list(
        active?: boolean,
        signal?: AbortSignal,
    ): Promise<ProductivityWorkType[]> {

        const response = await apiClient.get<
            ApiResponse<ProductivityWorkType[]>
        >(BASE_URL, {
            params: {
                active,
            },
            signal,
        });

        return response.data.data;
    },

    async create(
        request: CreateProductivityWorkTypeRequest,
    ): Promise<ProductivityWorkType> {

        const response = await apiClient.post<
            ApiResponse<ProductivityWorkType>
        >(BASE_URL, request);

        return response.data.data;
    },

    async update(
        id: number,
        request: UpdateProductivityWorkTypeRequest,
    ): Promise<ProductivityWorkType> {

        const response = await apiClient.put<
            ApiResponse<ProductivityWorkType>
        >(`${BASE_URL}/${id}`, request);

        return response.data.data;
    },
};