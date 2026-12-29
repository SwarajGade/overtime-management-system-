import { Box } from "@mui/material";
import type { PerformanceSummaryFilters } from "../types/performanceSummary.types";
import { useDepartmentPerformance } from "../hooks/useDepartmentPerformance";
import DepartmentSummaryCard from "../components/department/DepartmentSummaryCard";
import DepartmentScoreChart from "../components/department/DepartmentScoreChart";
import DepartmentPerformanceTable from "../components/summary/DepartmentPerformanceTable";
import PerformanceQueryState from "../components/common/PerformanceQueryState";
export default function DepartmentPerformancePage({ filters }: { filters: PerformanceSummaryFilters }) {
  const query = useDepartmentPerformance(filters);
  if (query.isPending || query.isError) return <PerformanceQueryState loading={query.isPending} error={query.error} retry={() => void query.refetch()} />;
  const departments = query.data ?? [];
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" }, gap: 2 }}>
      {departments.map(department => <DepartmentSummaryCard key={department.id} department={department} />)}
    </Box>
    <DepartmentScoreChart rows={departments} />
    <DepartmentPerformanceTable rows={departments} />
  </Box>;
}
