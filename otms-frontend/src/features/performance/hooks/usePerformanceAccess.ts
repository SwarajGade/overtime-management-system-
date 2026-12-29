import { useAccess } from "../../auth/hooks/useAccess";
import { useAuth } from "../../auth/hooks/useAuth";
export function usePerformanceAccess() {
  const { user } = useAuth();
  const access = useAccess();
  const permissions = access.data?.permissions ?? [];
  const has = (code: string) => !!user && permissions.includes(code);
  const employee = has("PERFORMANCE_EMPLOYEE");
  const create = employee && has("PERFORMANCE_EVALUATION_CREATE");
  const update = employee && has("PERFORMANCE_EVALUATION_UPDATE");
  const submit = employee && has("PERFORMANCE_EVALUATION_SUBMIT");
  const approve = employee && has("PERFORMANCE_EVALUATION_APPROVE");
  const reject = employee && has("PERFORMANCE_EVALUATION_REJECT");
  return { employee, summary: has("PERFORMANCE_SUMMARY_VIEW"), create, update, submit, approve, reject,
    review: approve || reject, editor: create || update || submit,
    reopen: update && has("PERFORMANCE_EVALUATION_REOPEN"), criteria: employee && has("PERFORMANCE_CRITERIA_MANAGE"),
    key: ["performance", user?.id ?? null, [...permissions].sort().join("|")] as const };
}
export const performanceQueryOptions = { retry: false, staleTime: 0, gcTime: 0, refetchOnWindowFocus: false } as const;
