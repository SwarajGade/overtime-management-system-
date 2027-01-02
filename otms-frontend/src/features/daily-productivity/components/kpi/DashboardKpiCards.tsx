
import Box from "@mui/material/Box";

import KpiCard, { KpiArtwork } from "./KpiCard";
import { kpiThemes } from "./kpiThemes";

import type { DashboardKpiCardsProps } from "./kpiTypes";

export default function DashboardKpiCards({
  idleValue,
  topProductivityValue,
  averageProductivityValue,
  targetAchievementValue,

  idleTrend,
  topProductivityTrend,
  averageProductivityTrend,
  targetAchievementTrend,
}: DashboardKpiCardsProps) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(1, minmax(0, 1fr))",
          sm: "repeat(2, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))",
        },
        gap: "12px",
        width: "100%",
        minWidth: 0,
      }}
    >
      <KpiCard
        title="Idle Overall Time"
        value={idleValue}
        icon={<KpiArtwork kind="hourglass" />}
        theme={kpiThemes.blue}
        trend={idleTrend}
      />

      <KpiCard
        title="Top Productivity"
        value={topProductivityValue}
        icon={<KpiArtwork kind="growth" />}
        theme={kpiThemes.green}
        trend={topProductivityTrend}
      />

      <KpiCard
        title="Avg Productivity"
        value={averageProductivityValue}
        icon={<KpiArtwork kind="bars" />}
        theme={kpiThemes.purple}
        trend={averageProductivityTrend}
      />

      <KpiCard
        title="Target Achievement"
        value={targetAchievementValue}
        icon={<KpiArtwork kind="target" />}
        theme={kpiThemes.orange}
        trend={targetAchievementTrend}
      />
    </Box>
  );
}
