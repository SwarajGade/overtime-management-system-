
export const topPerformerConfig = {
  panel: {
    minHeight: 286,
    padding: 10,
  },

  podium: {
    first: {
      height: 136,
      avatarSize: 64,
    },
    second: {
      height: 112,
      avatarSize: 55,
    },
    third: {
      height: 102,
      avatarSize: 55,
    },
  },

  effects: {
    lightRays: true,
    winnerSpotlight: true,
    podiumGlow: true,
    stageBase: true,
  },

  animation: {
    enabled: false,
  },

  colors: {
    gold: {
      border: "#ffe16a",
      glow: "rgba(255,193,45,.55)",
      background:
        "linear-gradient(180deg,#fff18a 0%,#f5bd35 48%,#b96a08 100%)",
    },
    silver: {
      border: "#b9dcff",
      glow: "rgba(151,205,255,.28)",
      background:
        "linear-gradient(180deg,#dceafa 0%,#8da9c9 38%,#344f73 100%)",
    },
    bronze: {
      border: "#e8b477",
      glow: "rgba(220,146,68,.28)",
      background:
        "linear-gradient(180deg,#e8ad69 0%,#b8793c 48%,#623c22 100%)",
    },
  },
} as const;
