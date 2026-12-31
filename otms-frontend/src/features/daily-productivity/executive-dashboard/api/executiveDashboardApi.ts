import { dashboardEmployees, dashboardInsights, dashboardKpis, productivityTrend, workTypeShares } from "../data/dashboardMockData";

/** Mock-backed data boundary. Replace this implementation with HTTP calls after frontend sign-off. */
export async function getExecutiveDashboardMock(cell = "212") {
  await new Promise((resolve) => window.setTimeout(resolve, 180));
  // Different mock snapshots make the cell selector testable before API integration.
  const adjustment = cell === "all" ? 1.8 : cell === "214" ? -3.4 : cell === "216" ? -7.2 : 0;
  const employees = dashboardEmployees.map((employee) => ({
    ...employee,
    productivity: Math.max(0, Math.min(100, employee.productivity + adjustment)),
    production: Math.round(employee.production * (1 + adjustment / 100)),
  })).sort((a, b) => b.productivity - a.productivity);
  const kpis = dashboardKpis.map((item) => item.icon === "top"
    ? { ...item, value: `${employees[0]?.productivity.toFixed(1) ?? "0.0"}%` }
    : item.icon === "average"
      ? { ...item, value: `${(employees.reduce((sum, employee) => sum + employee.productivity, 0) / Math.max(employees.length, 1)).toFixed(1)}%` }
      : item);
  return {
    kpis,
    employees,
    trend: productivityTrend.map((point) => ({ ...point, productivity: Math.max(0, Math.min(100, point.productivity + adjustment)) })),
    workTypes: workTypeShares,
    insights: dashboardInsights,
    lastUpdated: "10:45 AM",
  };
}
