import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";

import { userApi } from "../api/userApi";

import type {
  UserFilters,
  CreateUserRequest,
  UpdateUserRequest,
  UpdateUserStatusRequest,
  ResetPasswordRequest,
} from "../types/user.types";

export const userKeys = {
  all: ["users"] as const,

  lists: () =>
    [...userKeys.all, "list"] as const,

  list: (filters: UserFilters) =>
    [...userKeys.lists(), filters] as const,

  detail: (id: number) =>
    [...userKeys.all, "detail", id] as const,

  availableEmployees: () =>
    [...userKeys.all, "available-employees"] as const,
};

export function useUsers(filters: UserFilters) {
  return useQuery({
    queryKey: userKeys.list(filters),
    queryFn: () => userApi.getUsers(filters),
    placeholderData: keepPreviousData,
  });
}

export function useAvailableEmployees(enabled = true) {
  return useQuery({
    queryKey: userKeys.availableEmployees(),
    queryFn: () => userApi.getAvailableEmployees(),
    enabled,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: CreateUserRequest) =>
      userApi.createUser(request),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: userKeys.all,
      });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      request,
    }: {
      id: number;
      request: UpdateUserRequest;
    }) => userApi.updateUser(id, request),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: userKeys.all,
      });
    },
  });
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      request,
    }: {
      id: number;
      request: UpdateUserStatusRequest;
    }) => userApi.updateUserStatus(id, request),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: userKeys.all,
      });
    },
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: ({
      id,
      request,
    }: {
      id: number;
      request: ResetPasswordRequest;
    }) => userApi.resetPassword(id, request),
  });
}