import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { permissionApi } from "../api/permissionApi";
import type { UpdatePermissionRequest, CreatePermissionRequest } from "../types/permission.types";

export function usePermissions() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["permissions"], queryFn: ({ signal }) => permissionApi.list(signal) });
  const update = useMutation({
    mutationFn: ({ id, request }: { id: number; request: UpdatePermissionRequest }) => permissionApi.update(id, request),
    onSuccess: () => client.invalidateQueries({ queryKey: ["permissions"] }),
  });
  const create = useMutation({
    mutationFn: (request: CreatePermissionRequest) => permissionApi.create(request),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["permissions"] }),
        client.invalidateQueries({ queryKey: ["access"] }),
      ]);
    },
  });
  const updateStatus = useMutation({
    mutationFn: ({ id, active, version }: { id: number; active: boolean; version: number }) =>
      permissionApi.updateStatus(id, active, version),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["permissions"] }),
        client.invalidateQueries({ queryKey: ["access"] }),
        client.invalidateQueries({ queryKey: ["applications-admin"] }),
      ]);
    },
  });
  return { query, update, create, updateStatus };
}
