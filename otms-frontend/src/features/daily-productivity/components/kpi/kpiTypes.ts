
import type { ReactNode } from "react";

export interface KpiTrend {
  text: string;
  positive: boolean;
}

export interface KpiTheme {
  stops: readonly [string, string, string, string, string];
  border: string;
  icon: string;
  outerGlow: string;
  innerGlow: string;
}

export interface KpiCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  theme: KpiTheme;
  trend?: KpiTrend | null;
}

export interface DashboardKpiCardsProps {
  idleValue: string;
  topProductivityValue: string;
  averageProductivityValue: string;
  targetAchievementValue: string;

  idleTrend?: KpiTrend | null;
  topProductivityTrend?: KpiTrend | null;
  averageProductivityTrend?: KpiTrend | null;
  targetAchievementTrend?: KpiTrend | null;
}
