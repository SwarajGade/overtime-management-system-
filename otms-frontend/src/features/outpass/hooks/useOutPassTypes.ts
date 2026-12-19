import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import { outpassApi } from "../outpassApi";

import type {
    CreateOutpassTypeRequest,
    UpdateOutpassTypeRequest,
} from "../outpass.types";

const QUERY_KEY = ["outpass", "types"] as const;

export function useOutpassTypes(
    page = 0,
    size = 20,
    active?: boolean,
) {

    return useQuery({
        queryKey: [...QUERY_KEY, page, size, active],

        queryFn: ({ signal }) =>
            outpassApi.getTypes(
                page,
                size,
                active,
                signal,
            ),
    });
}

export function useActiveOutpassTypes(enabled = true) {

    return useQuery({
        queryKey: [...QUERY_KEY, "active"],
        enabled,

        queryFn: ({ signal }) =>
            outpassApi.getActiveTypes(signal),
    });
}

export function useCreateOutpassType() {

    const queryClient = useQueryClient();

    return useMutation({

        mutationFn: (
            request: CreateOutpassTypeRequest,
        ) => outpassApi.createType(request),

        onSuccess: () =>
            queryClient.invalidateQueries({
                queryKey: QUERY_KEY,
            }),
    });
}

export function useUpdateOutpassType() {

    const queryClient = useQueryClient();

    return useMutation({

        mutationFn: ({
            id,
            request,
        }: {
            id: number;
            request: UpdateOutpassTypeRequest;
        }) => outpassApi.updateType(id, request),

        onSuccess: () =>
            queryClient.invalidateQueries({
                queryKey: QUERY_KEY,
            }),
    });
}

export function useAllOutpassTypes() {

    return useQuery({
        queryKey: [...QUERY_KEY, "all"],

        queryFn: ({ signal }) =>
            outpassApi.getAllTypes(signal),
    });
}
export function useUpdateOutpassTypeStatus() {

    const queryClient = useQueryClient();

    return useMutation({

        mutationFn: ({
            id,
            active,
            version,
        }: {
            id: number;
            active: boolean;
            version: number;
        }) => outpassApi.updateTypeStatus(
            id,
            { active, version },
        ),

        onSuccess: () =>
            queryClient.invalidateQueries({
                queryKey: QUERY_KEY,
            }),
    });


}
