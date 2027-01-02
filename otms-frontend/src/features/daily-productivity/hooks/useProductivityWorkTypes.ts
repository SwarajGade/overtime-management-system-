import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import {
    productivityWorkTypeApi,
} from "../api/productivityWorkTypeApi";

import type {
    CreateProductivityWorkTypeRequest,
    UpdateProductivityWorkTypeRequest,
} from "../types/productivityWorkType.types";

const QUERY_KEY = [
    "daily-productivity",
    "work-types",
] as const;

export function useProductivityWorkTypes(
    active?: boolean,
    enabled = true,
) {
    return useQuery({
        queryKey: [
            ...QUERY_KEY,
            active ?? "all",
        ],

        queryFn: ({ signal }) =>
            productivityWorkTypeApi.list(
                active,
                signal,
            ),

        enabled,
        staleTime: 60 * 1000,
    });
}

export function useCreateProductivityWorkType() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (
            request: CreateProductivityWorkTypeRequest,
        ) => productivityWorkTypeApi.create(request),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: QUERY_KEY,
            });
        },
    });
}

export function useUpdateProductivityWorkType() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            request,
        }: {
            id: number;
            request: UpdateProductivityWorkTypeRequest;
        }) => productivityWorkTypeApi.update(
            id,
            request,
        ),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: QUERY_KEY,
            });
        },
    });
}
