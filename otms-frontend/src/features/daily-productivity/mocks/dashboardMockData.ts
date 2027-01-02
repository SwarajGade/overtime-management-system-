
import type {
  ProductivityTrendPoint,
  WorkTypePerformance,
} from "../production/types/companyProductivity.types";
import type { ProductionRankRow } from "../ranking/types/productivityRanking.types";

export type DashboardMockEmployee = ProductionRankRow & {
  avatarUrl: string | null;
  department: string;
  cellCode: string;
};

export type DashboardMockKpi = {
  id:
    | "idle-time"
    | "top-productivity"
    | "average-productivity"
    | "target-achievement";
  displayValue: string;
  label: string;
  icon: "hourglass" | "trend" | "analytics" | "target";
  trendValue: string;
  trendDirection: "up" | "down";
  theme: "blue" | "green" | "purple" | "orange";
  explanation?: string;
};

const employeeNames = [
  ["Ashok Chary", 98.5],
  ["Santu Maity", 92.4],
  ["Abdul Jabbar Ansary", 88.1],
  ["Alok Karati", 81.5],
  ["Aryen Khan", 76.0],
  ["Ali Hossen Sekh", 68.4],
  ["Nikhil Das", 60.0],
  ["Ravi Kumar", 55.0],
  ["Imran Sheikh", 53.1],
  ["Kiran Rao", 50.0],
] as const;

// Employee portrait paths relative to the public directory.
const employeeAvatars: Record<string, string> = {
  "Ashok Chary": "/images/productivity/ashok-chary.webp",
  "Santu Maity": "/images/productivity/santu-maity.webp",
  "Abdul Jabbar Ansary":
    "/images/productivity/abdul-jabbar-ansary.webp",
};

export const DASHBOARD_MOCK_EMPLOYEES: DashboardMockEmployee[] =
  employeeNames.map(([fullName, productivityPercentage], index) => ({
    rank: index + 1,
    mainKarigerId: index + 1,
    employeeCode: `DEMO-${String(index + 1).padStart(3, "0")}`,
    fullName,
    totalProduction: productivityPercentage * 10,
    productivityPercentage,
    avatarUrl: employeeAvatars[fullName] ?? null,
    department: "Productivity Demo Cell",
    cellCode: "212",
  }));

export const DASHBOARD_MOCK_KPIS: DashboardMockKpi[] = [
  {
    id: "idle-time",
    displayValue: "14h 20m",
    label: "Idle Overall Time",
    icon: "hourglass",
    trendValue: "-2.4%",
    trendDirection: "down",
    theme: "blue",
    explanation: "Demo attendance and idle-time summary",
  },
  {
    id: "top-productivity",
    displayValue: "98.5%",
    label: "Top Productivity",
    icon: "trend",
    trendValue: "+2.1%",
    trendDirection: "up",
    theme: "green",
  },
  {
    id: "average-productivity",
    displayValue: "72.3%",
    label: "Avg Productivity",
    icon: "analytics",
    trendValue: "+1.7%",
    trendDirection: "up",
    theme: "purple",
  },
  {
    id: "target-achievement",
    displayValue: "95%",
    label: "Target Achievement",
    icon: "target",
    trendValue: "+3%",
    trendDirection: "up",
    theme: "orange",
  },
];

export const DASHBOARD_MOCK_TREND: ProductivityTrendPoint[] = [
  { date: "27-12", productivity: 68.2 },
  { date: "28-12", productivity: 71.5 },
  { date: "29-12", productivity: 74.3 },
  { date: "30-12", productivity: 76.1 },
  { date: "31-12", productivity: 80.5 },
  { date: "01-01", productivity: 83.2 },
  { date: "02-01", productivity: 98.5 },
];

export const DASHBOARD_MOCK_WORK_TYPES: WorkTypePerformance[] = [
  { name: "Rangini", actual: 2588.34, target: 1000, productivity: 35.8 },
  { name: "Tzeira", actual: 2046.09, target: 1000, productivity: 28.3 },
  { name: "Bandini", actual: 1605.06, target: 1000, productivity: 22.2 },
  { name: "Vilandi", actual: 990.51, target: 1000, productivity: 13.7 },
];

export const DASHBOARD_MOCK_DATA = {
  employees: DASHBOARD_MOCK_EMPLOYEES,
  kpis: DASHBOARD_MOCK_KPIS,
  trend: DASHBOARD_MOCK_TREND,
  workTypes: DASHBOARD_MOCK_WORK_TYPES,
};

export function validateDashboardMockData() {
  const employees = DASHBOARD_MOCK_DATA.employees;

  const average =
    employees.reduce(
      (sum, employee) => sum + employee.productivityPercentage,
      0,
    ) / employees.length;

  const workTypeTotal = DASHBOARD_MOCK_DATA.workTypes.reduce(
    (sum, item) => sum + item.productivity,
    0,
  );

  const rankedCorrectly = employees.every(
    (employee, index) =>
      employee.rank === index + 1 &&
      (index === 0 ||
        employee.productivityPercentage <=
          employees[index - 1].productivityPercentage),
  );

  return (
    employees.length === 10 &&
    employees[0].productivityPercentage === 98.5 &&
    Number(average.toFixed(1)) === 72.3 &&
    rankedCorrectly &&
    DASHBOARD_MOCK_DATA.trend.at(-1)?.productivity === 98.5 &&
    Number(workTypeTotal.toFixed(1)) === 100 &&
    [
      ...employees.map((employee) => employee.productivityPercentage),
      ...DASHBOARD_MOCK_DATA.workTypes.map((item) => item.productivity),
    ].every((value) => value >= 0 && value <= 100)
  );
}

if (!validateDashboardMockData()) {
  throw new Error(
    "Daily Productivity dashboard demo data failed validation.",
  );
}
