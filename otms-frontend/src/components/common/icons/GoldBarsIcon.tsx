import { useId } from "react";
import SvgIcon, { type SvgIconProps } from "@mui/material/SvgIcon";

const bars = [
  [2, 43],
  [22, 43],
  [42, 43],
  [12, 29],
  [32, 29],
  [22, 15],
] as const;

export default function GoldBarsIcon(props: SvgIconProps) {
  const gradientId = useId();

  return (
    <SvgIcon {...props} viewBox="0 0 64 64">
      <defs>
        <linearGradient
          id={gradientId}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#FFF6A0" />
          <stop offset="45%" stopColor="#FFD740" />
          <stop offset="100%" stopColor="#E59A00" />
        </linearGradient>
      </defs>

      {/* Gold bars */}
      {bars.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path
            d="M0 12 L5 0 H15 L20 12Z"
            fill={`url(#${gradientId})`}
            stroke="#B77900"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />

          <path
            d="M0 12 H20 V15 H0Z"
            fill="#C88A00"
          />

          <path
            d="M6 2.5 H14"
            stroke="#FFF8CC"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </g>
      ))}

      {/* Golden light rays */}
      <path
        d="M32 3 V9
           M20 5 L23 10
           M44 5 L41 10
           M12 12 L18 15
           M52 12 L46 15"
        fill="none"
        stroke="#F5B700"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Upper-right sparkle */}
      <path
        d="M41 9
           Q41 17 49 17
           Q41 17 41 25
           Q41 17 33 17
           Q41 17 41 9Z"
        fill="#FFFBE6"
        stroke="#EAB308"
        strokeWidth="0.5"
      />
    </SvgIcon>
  );
}