
import { Box, Paper, SvgIcon, Typography } from "@mui/material";

import type { KpiCardProps } from "./kpiTypes";

export type KpiArtworkKind = "hourglass" | "growth" | "bars" | "target";

export function KpiArtwork({ kind }: { kind: KpiArtworkKind }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 4.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  return (
    <SvgIcon viewBox="0 0 64 64">
      {kind === "hourglass" && (
        <>
          <path
            {...common}
            d="M14 7h36M14 57h36M19 9v8c0 8 13 11 13 15s-13 7-13 15v8M45 9v8c0 8-13 11-13 15s13 7 13 15v8"
          />
          <path
            fill="currentColor"
            d="M23 19h18c-2 5-7 7-9 10-2-3-7-5-9-10ZM22 54c1-7 7-8 10-13 3 5 9 6 10 13Z"
          />
        </>
      )}

      {kind === "growth" && (
        <>
          <path
            fill="currentColor"
            d="M7 45h10v14H7zM21 37h10v22H21zM35 28h10v31H35zM49 19h9v40h-9z"
          />
          <path
            {...common}
            d="M7 36 22 22l10 7L54 9M42 9h12v12"
          />
        </>
      )}

      {kind === "bars" && (
        <>
          <path
            fill="currentColor"
            d="M8 42h12v17H8zM26 32h12v27H26zM44 21h12v38H44z"
          />
          <path
            {...common}
            d="M8 29 25 24 39 15 53 8"
          />
        </>
      )}

      {kind === "target" && (
        <>
          <circle {...common} cx="29" cy="35" r="24" />
          <circle {...common} cx="29" cy="35" r="15" />
          <circle cx="29" cy="35" r="6" fill="currentColor" />
          <path {...common} d="M29 35 51 13M43 13h10v10" />
        </>
      )}
    </SvgIcon>
  );
}

export default function KpiCard({
  title,
  value,
  icon,
  theme,
  trend,
}: KpiCardProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        position: "relative",
        isolation: "isolate",
        overflow: "hidden",
        boxSizing: "border-box",

        // REFERENCE CARD DIMENSIONS
        display: "flex",
        alignItems: "center",
        gap: { xs: 1.25, md: 1.5 },
        px: { xs: 1.5, md: 1.75 },
        height: { xs: 96, sm: 98 },
        minWidth: 0,
        borderRadius: "16px",

        color: "#FFFFFF",

        // DARK CENTRE + COLOURED EDGE LIGHTING
        background: `
          radial-gradient(
            ellipse at 12% 50%,
            ${theme.icon}30 0%,
            ${theme.icon}18 15%,
            transparent 38%
          ),
          linear-gradient(
            180deg,
            rgba(255,255,255,.15) 0%,
            rgba(255,255,255,.04) 25%,
            transparent 55%
          ),
          linear-gradient(
            110deg,
            ${theme.stops[0]} 0%,
            ${theme.stops[1]} 23%,
            ${theme.stops[2]} 50%,
            ${theme.stops[3]} 77%,
            ${theme.stops[4]} 100%
          )
        `,

        // NEON BORDER
        border: `2px solid ${theme.border}`,

        // CONTROLLED NEON GLOW
        boxShadow: `
          0 0 4px ${theme.outerGlow},
          0 0 10px ${theme.outerGlow},
          0 0 19px ${theme.outerGlow},
          inset 0 1px 0 rgba(255,255,255,.35),
          inset 0 0 13px ${theme.innerGlow}
        `,

        transition: "box-shadow 180ms ease, transform 180ms ease",

        "&:hover": {
          transform: "translateY(-1px)",
          boxShadow: `
            0 0 6px ${theme.outerGlow},
            0 0 14px ${theme.outerGlow},
            0 0 24px ${theme.outerGlow},
            inset 0 1px 0 rgba(255,255,255,.4),
            inset 0 0 16px ${theme.innerGlow}
          `,
        },

        // TOP LIGHT REFLECTION
        "&::before": {
          content: '""',
          position: "absolute",
          top: 0,
          left: 20,
          right: 20,
          height: 2,
          borderRadius: "99px",
          background: `linear-gradient(
            90deg,
            transparent,
            ${theme.icon},
            rgba(255,255,255,.9),
            ${theme.icon},
            transparent
          )`,
          boxShadow: `0 0 7px ${theme.icon}`,
          pointerEvents: "none",
        },
      }}
    >
      {/* KPI ICON */}
      <Box
        sx={{
          color: theme.icon,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,

          filter: `
            drop-shadow(0 0 2px ${theme.icon})
            drop-shadow(0 0 5px ${theme.icon}88)
          `,

          "& svg": {
            fontSize: { xs: 46, sm: 52, md: 56 },
          },
        }}
      >
        {icon}
      </Box>

      {/* KPI TEXT */}
      <Box
        sx={{
          minWidth: 0,
          flex: 1,
          fontFamily: "Roboto, Arial, sans-serif",
          textShadow: "0 1px 3px rgba(0,0,0,.3)",
        }}
      >
        {/* VALUE */}
        <Typography
          noWrap
          sx={{
            fontFamily: "inherit",
            fontSize: { xs: 26, sm: 29, md: 32 },
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: "-0.5px",
            fontVariantNumeric: "tabular-nums",
            color: "#FFFFFF",
          }}
        >
          {value}
        </Typography>

        {/* TITLE */}
        <Typography
          noWrap
          title={title}
          sx={{
            fontFamily: "inherit",
            mt: "5px",
            fontSize: { xs: 13, sm: 14, md: 15.5 },
            fontWeight: 700,
            lineHeight: 1.15,
            color: "#FFFFFF",
          }}
        >
          {title}
        </Typography>

        {/* TREND */}
        {trend && (
          <Typography
            noWrap
            sx={{
              fontFamily: "inherit",
              mt: "4px",
              fontSize: 12,
              fontWeight: 700,
              lineHeight: 1.1,
              color: trend.positive ? "#65FF91" : "#FF747E",
            }}
          >
            {trend.positive ? "▲" : "▼"} {trend.text}
          </Typography>
        )}
      </Box>
    </Paper>
  );
}
