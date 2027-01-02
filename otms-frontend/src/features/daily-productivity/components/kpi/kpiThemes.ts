
import type { KpiTheme } from "./kpiTypes";

export const kpiThemes: Record<
  "blue" | "green" | "purple" | "orange",
  KpiTheme
> = {
  blue: {
    stops: [
      "#0755C9",
      "#073C9B",
      "#05265F",
      "#073C9B",
      "#0755C9",
    ],
    border: "#35B8FF",
    icon: "#70D5FF",
    outerGlow: "rgba(32,161,255,.42)",
    innerGlow: "rgba(67,172,255,.13)",
  },

  green: {
    stops: [
      "#00A82B",
      "#007B24",
      "#004A1B",
      "#007B24",
      "#00A82B",
    ],
    border: "#27E85B",
    icon: "#63FF8C",
    outerGlow: "rgba(0,220,65,.38)",
    innerGlow: "rgba(76,255,119,.12)",
  },

  purple: {
    stops: [
      "#7800C9",
      "#52008D",
      "#2D075C",
      "#55008F",
      "#7900C7",
    ],
    border: "#B23AFF",
    icon: "#D77BFF",
    outerGlow: "rgba(177,48,255,.40)",
    innerGlow: "rgba(209,122,255,.14)",
  },

  orange: {
    stops: [
      "#E58A00",
      "#B85B00",
      "#713000",
      "#B85B00",
      "#E58A00",
    ],
    border: "#FFB52E",
    icon: "#FFE071",
    outerGlow: "rgba(255,160,22,.40)",
    innerGlow: "rgba(255,198,69,.13)",
  },
};
