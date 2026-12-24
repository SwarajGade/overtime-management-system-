import type {
  OutpassNumberPrefix,
  OutpassTypeFormValues,
} from "./outpass.types";

export const OUTPASS_COLORS = [
  "#2563EB",
  "#16A34A",
  "#CA8A04",
  "#DC2626",
  "#9333EA",
  "#0891B2",
  "#EA580C",
  "#DB2777",
  "#475569",
  "#111827",
  "#c46767"
] as const;

export const MOVEMENT_TYPE_OPTIONS = [
  {
    label: "Internal Movement",
    value: "INTERNAL",
  },
  {
    label: "External Movement",
    value: "EXTERNAL",
  },
] as const;

export const PASS_TYPE_STATUS_OPTIONS = [
  {
    label: "All Statuses",
    value: "ALL",
  },
  {
    label: "Active",
    value: "ACTIVE",
  },
  {
    label: "Inactive",
    value: "INACTIVE",
  },
] as const;

export const NUMBER_PREFIX_OPTIONS: {
  value: OutpassNumberPrefix;
  label: string;
}[] = [
  {
    value: "OP",
    label: "OP — General Outpass",
  },
  {
    value: "GP",
    label: "GP — Gold / Stones Pass",
  },
];

export const NUMBER_PREFIX_LABELS: Record<
  OutpassNumberPrefix,
  string
> = {
  OP: "General Outpass",
  GP: "Gold / Stones Pass",
};

export const INITIAL_OUTPASS_TYPE_FORM:
  OutpassTypeFormValues = {

    code: "",
    name: "",
    description: "",
    colorCode: "#2563EB",
    movementType: "INTERNAL",

    // Default numbering category for new pass types.
    numberPrefix: "OP",

    defaultDurationMinutes: "",
    maxDurationMinutes: "",

    approvalRequired: true,
    verificationRequired: true,
    returnRequired: true,
    reasonRequired: true,
  };