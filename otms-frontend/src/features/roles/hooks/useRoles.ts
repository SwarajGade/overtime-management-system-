import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { roleApi } from "../api/roleApi";

import type {
  Role,
  CreateRoleRequest,
  UpdateRoleRequest,
  UpdateRoleStatusRequest,
} from "../types/role.types";

export const ROLE_QUERY_KEY = ["roles"] as const;

const EMPTY_ROLES: Role[] = [];

export function useRoles(enabled = true) {

  const queryClient = useQueryClient();

  const rolesQuery = useQuery({
    queryKey: ROLE_QUERY_KEY,

    queryFn: ({ signal }) =>
      roleApi.getAll(undefined, undefined, signal),

    enabled,
  });

  const refreshRoles = () =>
    queryClient.invalidateQueries({
      queryKey: ROLE_QUERY_KEY,
    });

  const createMutation = useMutation({
    mutationFn: (request: CreateRoleRequest) =>
      roleApi.create(request),

    onSuccess: refreshRoles,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      request,
    }: {
      id: number;
      request: UpdateRoleRequest;
    }) => roleApi.update(id, request),

    onSuccess: refreshRoles,
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      request,
    }: {
      id: number;
      request: UpdateRoleStatusRequest;
    }) => roleApi.updateStatus(id, request),

    onSuccess: refreshRoles,
  });

  return {
    roles: rolesQuery.data ?? EMPTY_ROLES,
    rolesQuery,
    createMutation,
    updateMutation,
    statusMutation,
    refreshRoles,
  };
}