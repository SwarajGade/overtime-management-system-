import { Chip } from "@mui/material";
import { gradeLabel } from "../../utils/performanceGradeUtils";
export default function PerformanceGradeChip({ grade }: { grade: string | null }) {
  return grade ? <Chip size="small" label={gradeLabel(grade)} variant="outlined" /> : <>—</>;
}
