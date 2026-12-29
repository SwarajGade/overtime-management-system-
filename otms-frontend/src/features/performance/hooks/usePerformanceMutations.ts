import { useMutation, useQueryClient } from "@tanstack/react-query";
import { employeePerformanceApi } from "../api/employeePerformanceApi";
import { performanceCriteriaApi } from "../api/performanceCriteriaApi";
import type { CreateEvaluationRequest, UpdateEvaluationRequest, DecisionRequest } from "../types/employeePerformance.types";
import type { CreateCriterionRequest, UpdateCriterionRequest, CriterionStatusRequest } from "../types/performanceCriteria.types";
import { usePerformanceAccess } from "./usePerformanceAccess";
export function usePerformanceMutations() {
  const client = useQueryClient();
  const { key } = usePerformanceAccess();
  const invalidate = () => client.invalidateQueries({ queryKey: key });
  const create = useMutation({ mutationFn: (data: CreateEvaluationRequest) => employeePerformanceApi.create(data), onSuccess: invalidate, retry: false });
  const update = useMutation({ mutationFn: ({ id, data }: { id: number; data: UpdateEvaluationRequest }) => employeePerformanceApi.update(id, data), onSuccess: invalidate, retry: false });
  const submit = useMutation({ mutationFn: ({ id, revision }: { id: number; revision: number }) => employeePerformanceApi.submit(id, revision), onSuccess: invalidate, retry: false });
  const decision = useMutation({ mutationFn: ({ id, action, data }: { id: number; action: "approve" | "reject" | "reopen"; data: DecisionRequest }) => employeePerformanceApi.decide(id, action, data), onSuccess: invalidate, retry: false });
  return { create, update, submit, decision };
}
export function useCriteriaMutations() {
  const client = useQueryClient();
  const { key } = usePerformanceAccess();
  const invalidate = () => client.invalidateQueries({ queryKey: key });
  const create = useMutation({ mutationFn: (data: CreateCriterionRequest) => performanceCriteriaApi.create(data), onSuccess: invalidate, retry: false });
  const update = useMutation({ mutationFn: ({ id, data }: { id: number; data: UpdateCriterionRequest }) => performanceCriteriaApi.update(id, data), onSuccess: invalidate, retry: false });
  const status = useMutation({ mutationFn: ({ id, data }: { id: number; data: CriterionStatusRequest }) => performanceCriteriaApi.status(id, data), onSuccess: invalidate, retry: false });
  return { create, update, status };
}
