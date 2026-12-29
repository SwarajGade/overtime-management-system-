export interface PerformanceCriterion {
  id: number;
  code: string;
  name: string;
  description: string;
  unit: string;
  defaultNorm: number | null;
  maximumMarks: number;
  calculationType: string | null;
  active: boolean;
  displayOrder: number;
}
