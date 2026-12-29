export interface PerformanceCriterion { id: number; code: string; name: string; description: string | null; unit: string | null; defaultNorm: number | null; maximumMarks: number; calculationType: string | null; active: boolean; displayOrder: number }
export interface ManagedCriterion extends PerformanceCriterion {
  revision: number; usedInEvaluations: boolean; createdBy: number | null; updatedBy: number | null; createdAt: string; updatedAt: string;
}
export type CriterionFields = Pick<PerformanceCriterion, "name" | "description" | "unit" | "defaultNorm" | "maximumMarks" | "displayOrder">;
export interface CreateCriterionRequest extends CriterionFields { code: string; active: boolean }
export interface UpdateCriterionRequest extends CriterionFields { expectedRevision: number }
export interface CriterionStatusRequest { expectedRevision: number; active: boolean }
