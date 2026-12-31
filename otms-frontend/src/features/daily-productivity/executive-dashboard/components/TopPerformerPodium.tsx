import { useState } from "react";
import { Avatar, Box, Paper, Typography } from "@mui/material";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import type { DashboardEmployee } from "../types/executiveDashboard.types";

const podiumTheme = {
  1: {
    color: "#ffd23f",
    rim: "#ffe680",
    gradient: "linear-gradient(180deg, #b87c14 0%, #5c3a06 55%, #261602 100%)",
    height: "58%",
    glow: "0 0 28px rgba(255, 210, 63, 0.65)",
  },
  2: {
    color: "#5ec2ff",
    rim: "#a8deff",
    gradient: "linear-gradient(180deg, #275e9c 0%, #112d54 55%, #07152b 100%)",
    height: "46%",
    glow: "0 0 22px rgba(94, 194, 255, 0.45)",
  },
  3: {
    color: "#e88846",
    rim: "#ffb885",
    gradient: "linear-gradient(180deg, #7d3e1a 0%, #3d1c0a 55%, #1c0b03 100%)",
    height: "41%",
    glow: "0 0 22px rgba(232, 136, 70, 0.45)",
  },
} as const;

function EmployeeAvatar({
  person,
  first,
  color,
}: {
  person: DashboardEmployee;
  first: boolean;
  color: string;
}) {
  const [imageError, setImageError] = useState(false);
  const showPhoto = Boolean(person.photoUrl) && !imageError;

  return (
    <Avatar
      src={showPhoto ? person.photoUrl : undefined}
      alt={person.name}
      onError={() => setImageError(true)}
      sx={{
        width: first ? "72px !important" : "56px !important",
        height: first ? "72px !important" : "56px !important",
        mb: -1.4,
        zIndex: 2,
        bgcolor: "#14355e",
        color: "#e6f2ff",
        border: `3px solid ${color}`,
        boxShadow: `0 0 18px ${color}, inset 0 0 10px rgba(0,0,0,0.6)`,
      }}
    >
      {!showPhoto && (
        <PersonRoundedIcon
          sx={{
            fontSize: first ? 46 : 36,
            color: "#dcecff",
          }}
        />
      )}
    </Avatar>
  );
}

export default function TopPerformerPodium({
  employees,
}: {
  employees: DashboardEmployee[];
}) {
  // Display order: 2nd, 1st, 3rd
  const places = ([2, 1, 3] as const).filter((rank) => employees[rank - 1]);

  return (
    <Paper
      sx={{
        height: "100%",
        px: 1.5,
        pt: 1,
        pb: 0.5,
        display: "flex",
        alignItems: "stretch",
        justifyContent: "center",
        gap: 1,
        color: "#fff",
        border: "1.5px solid #2b82e6",
        overflow: "hidden",
        position: "relative",
        background:
          "radial-gradient(circle at 50% 28%, rgba(255, 195, 45, 0.35) 0%, rgba(16, 56, 117, 0.65) 45%, #041029 90%)",
        boxShadow: "0 0 22px rgba(21, 156, 255, 0.25)",
      }}
    >
      {places.length === 0 && (
        <Typography sx={{ m: "auto", fontSize: 13 }}>
          No performer data for this selection.
        </Typography>
      )}

      {places.map((rank) => {
        const person = employees[rank - 1];
        const theme = podiumTheme[rank];
        const first = rank === 1;

        return (
          <Box
            key={person.id}
            sx={{
              width: first ? "36%" : "32%",
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "flex-end",
            }}
          >
            {first && (
              <Box
                sx={{
                  fontSize: 28,
                  lineHeight: 0.9,
                  zIndex: 3,
                  filter: "drop-shadow(0 0 10px #ffd23f)",
                }}
              >
                👑
              </Box>
            )}

            <EmployeeAvatar person={person} first={first} color={theme.color} />

            {/* 3D Cylindrical Pedestal */}
            <Box
              sx={{
                width: "100%",
                height: theme.height,
                minHeight: 88,
                pt: 1.8,
                px: 0.5,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                textAlign: "center",
                borderRadius: "50% 50% 6px 6px / 16px 16px 6px 6px",
                border: `1.5px solid ${theme.color}`,
                borderTop: `4px solid ${theme.rim}`,
                background: theme.gradient,
                boxShadow: theme.glow,
              }}
            >
              <Box>
                <Typography
                  sx={{
                    fontSize: first ? 24 : 20,
                    fontWeight: 950,
                    lineHeight: 1,
                    color: theme.rim,
                    textShadow: `0 0 10px ${theme.color}`,
                  }}
                >
                  « {rank} »
                </Typography>

                <Typography
                  sx={{
                    mt: 0.3,
                    fontSize: first ? 12 : 11,
                    fontWeight: 800,
                    lineHeight: 1.15,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    maxWidth: "100%",
                  }}
                >
                  {person.name}
                </Typography>

                <Typography
                  sx={{
                    fontSize: first ? 12 : 11,
                    fontWeight: 900,
                    color: theme.rim,
                  }}
                >
                  {person.productivity.toFixed(1)}%
                </Typography>
              </Box>

              {first && (
                <Box
                  sx={{
                    width: "92%",
                    py: 0.25,
                    mb: 0.4,
                    borderRadius: 1,
                    background: "linear-gradient(90deg, #e09e19, #ffe066, #e09e19)",
                    color: "#1f1400",
                    fontSize: 20,
                    fontWeight: 950,
                    boxShadow: "0 0 10px rgba(255, 210, 63, 0.8)",
                  }}
                >
                  Top Performer
                </Box>
              )}
            </Box>
          </Box>
        );
      })}
    </Paper>
  );
}