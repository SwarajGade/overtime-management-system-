import { Box } from "@mui/material";
import type { PerformanceSummaryResponse } from "../../types/performanceSummary.types";
import DepartmentScoreChart from "../department/DepartmentScoreChart";
import PerformanceDistributionChart from "./PerformanceDistributionChart";
import CriteriaPerformanceChart from "./CriteriaPerformanceChart";
export default function PerformanceCharts({ data }: { data: PerformanceSummaryResponse }) {
  return <Box sx={{ display: "grid", gridTemplateColumns: "1fr", gap: 2 }}>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" }, gap: 2 }}>
      <DepartmentScoreChart rows={data.departmentRows} />
      <PerformanceDistributionChart status={data.statusDistribution} grades={data.gradeDistribution} />
    </Box>
    <CriteriaPerformanceChart rows={data.criteriaPerformance} />
  </Box>;
}
