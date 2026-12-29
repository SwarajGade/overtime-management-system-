import type {
  EmployeePerformanceReport,
  PerformancePeriod,
} from "./employeePerformance.types";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DEPARTMENTS = [
  "GHAT",
  "FILING",
  "POLISH",
  "SETTING",
  "CASTING",
  "FINISHING",
];

const YEARS = ["2024", "2025", "2026"];

const EMPLOYEE_COUNT = 100;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Deterministic number generation.
 * The same seed produces the same value.
 */
function numberBetween(
  seed: number,
  min: number,
  max: number,
): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  const fraction = value - Math.floor(value);

  return min + Math.floor(fraction * (max - min + 1));
}

/**
 * Temporary demo grading rules.
 * Actual rules will be supplied by backend later.
 */
function getGrade(efficiency: number) {
  if (efficiency >= 100) {
    return { grade: "A", gradeNumber: 1 };
  }

  if (efficiency >= 90) {
    return { grade: "B", gradeNumber: 2 };
  }

  if (efficiency >= 75) {
    return { grade: "C", gradeNumber: 3 };
  }

  return { grade: "D", gradeNumber: 4 };
}

/**
 * Generate one monthly performance record.
 */
function generateMonth(
  employeeIndex: number,
  year: string,
  monthIndex: number,
): PerformancePeriod {
  const seed =
    employeeIndex * 1000 +
    Number(year) * 100 +
    monthIndex * 17;

  const workingDays = numberBetween(seed + 1, 18, 28);
  const production = numberBetween(seed + 2, 2500, 9500);
  const efficiency = numberBetween(seed + 3, 45, 145);

  const gradeDetails = getGrade(efficiency);

  return {
    id: `${employeeIndex}-${year}-${monthIndex}`,
    period: MONTHS[monthIndex],
    workingDays,
    production,
    dayAverage: round(production / workingDays),
    efficiency,
    gradeNumber: gradeDetails.gradeNumber,
    grade: gradeDetails.grade,
    costPerGram: numberBetween(seed + 4, 35, 120),
    cash: numberBetween(seed + 5, -6000, 12000),
    absenteeism: numberBetween(seed + 6, 0, 10),
  };
}

/**
 * Generate multiple years of performance reports.
 */
const generatedReports: EmployeePerformanceReport[] =
  Array.from(
    { length: EMPLOYEE_COUNT },
    (_, employeeIndex) =>
      YEARS.map((year) => ({
        id: `employee-${employeeIndex + 1}-${year}`,

        punchNo: String(1000 + employeeIndex + 1),

        employeeName: `Demo Kariger ${String(
          employeeIndex + 1,
        ).padStart(3, "0")}`,

        department:
          DEPARTMENTS[employeeIndex % DEPARTMENTS.length],

        year,

        periods: MONTHS.map((_, monthIndex) =>
          generateMonth(employeeIndex + 1, year, monthIndex),
        ),
      })),
  ).flat();

/**
 * Generate daily performance records.
 */
function generateDailyPeriods(
  year: number,
  days: number,
): PerformancePeriod[] {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(
      Date.UTC(year, 0, index + 1),
    );

    const period = date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      timeZone: "UTC",
    });

    const efficiency = numberBetween(
      index + 100,
      40,
      150,
    );

    const production = numberBetween(
      index + 500,
      100,
      500,
    );

    const gradeDetails = getGrade(efficiency);

    return {
      id: `daily-${year}-${index + 1}`,
      period,
      workingDays: 1,
      production,
      dayAverage: production,
      efficiency,
      gradeNumber: gradeDetails.gradeNumber,
      grade: gradeDetails.grade,
      costPerGram: numberBetween(index + 800, 35, 100),
      cash: numberBetween(index + 900, -300, 700),
      absenteeism: 0,
    };
  });
}

/**
 * Large reports for testing chart rendering.
 */
const heavyReports: EmployeePerformanceReport[] = [
  {
    id: "heavy-30-days",
    punchNo: "TEST-030",
    employeeName: "Stress Test - 30 Days",
    department: "GHAT",
    year: "2026",
    periods: generateDailyPeriods(2026, 30),
  },
  {
    id: "heavy-90-days",
    punchNo: "TEST-090",
    employeeName: "Stress Test - 90 Days",
    department: "GHAT",
    year: "2026",
    periods: generateDailyPeriods(2026, 90),
  },
  {
    id: "heavy-365-days",
    punchNo: "TEST-365",
    employeeName: "Stress Test - 365 Days",
    department: "GHAT",
    year: "2025",
    periods: generateDailyPeriods(2025, 365),
  },
];

/**
 * All demo employee performance reports.
 * Not connected to any live employee data.
 */
export const demoReports: EmployeePerformanceReport[] = [
  {
    id: "reference-2024",
    punchNo: "250",
    employeeName: "JABBAR",
    year: "2024",
    periods: [
      {
        id: "p1",
        period: "April–May",
        workingDays: 46,
        production: 4187,
        dayAverage: 18,
        efficiency: 56,
        gradeNumber: 4,
        grade: "D",
        costPerGram: 77,
        cash: -4105,
        absenteeism: 13,
      },
      {
        id: "p2",
        period: "June–July",
        workingDays: 36,
        production: 4674,
        dayAverage: 26,
        efficiency: 80,
        gradeNumber: 3,
        grade: "C",
        costPerGram: 61,
        cash: -48,
        absenteeism: 32,
      },
      {
        id: "p3",
        period: "August–September",
        workingDays: 42,
        production: 8907,
        dayAverage: 36,
        efficiency: 111,
        gradeNumber: 1,
        grade: "A",
        costPerGram: 46,
        cash: 6100,
        absenteeism: 21,
      },
      {
        id: "p4",
        period: "October–November",
        workingDays: 46.5,
        production: 6233,
        dayAverage: 34,
        efficiency: 105,
        gradeNumber: 1,
        grade: "A",
        costPerGram: 51,
        cash: 1483,
        absenteeism: 12,
      },
    ],
  },

  {
    id: "example-incomplete",
    punchNo: "DEMO-02",
    employeeName: "Sample employee",
    year: "2025",
    periods: [
      { id: "e1", period: "January", efficiency: 96 },
      { id: "e2", period: "February", production: 3800 },
      { id: "e3", period: "March", efficiency: 102 },
    ],
  },

  ...heavyReports,
  ...generatedReports,
];