
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import {
    Avatar,
    Box,
    CircularProgress,
    Paper,
    Stack,
    Typography,
} from "@mui/material";

import "./TopPerformerPodium.css";

type DashboardEmployee = {
  fullName: string;
  productivityPercentage: number | string;
  avatarUrl?: string | null;
};

interface TopPerformerPodiumProps {
  rows: DashboardEmployee[];
  loading: boolean;
}

const podiumSlots = [
  { rank: 2, medal: "🥈", className: "silver", height: 112 },
  { rank: 1, medal: "👑", className: "gold", height: 145 },
  { rank: 3, medal: "🥉", className: "bronze", height: 105 },
] as const;

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

function formatPercentage(value: number | string) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue)
    ? `${numericValue.toFixed(1)}%`
    : "—";
}

export default function TopPerformerPodium({
  rows,
  loading,
}: TopPerformerPodiumProps) {
  return (
    <Paper elevation={0} className="top-performer">
      <Box className="top-performer__ambient" aria-hidden="true">
        <Box className="top-performer__rays" />
        <Box className="top-performer__winner-glow" />
        <Box className="top-performer__particles">
          <span>✦</span>
          <span>✦</span>
          <span>✧</span>
          <span>✦</span>
        </Box>
      </Box>

      <Stack className="top-performer__header" direction="row">
        <EmojiEventsRoundedIcon />
        <Typography>Top Performers</Typography>
      </Stack>

      {loading && rows.length === 0 ? (
        <Box className="top-performer__empty">
          <CircularProgress size={28} />
        </Box>
      ) : rows.length === 0 ? (
        <Box className="top-performer__empty">
          Select a cell to load the top performers.
        </Box>
      ) : (
        <Box className="top-performer__stage">
          {podiumSlots.map((slot) => {
            const employee = rows[slot.rank - 1];
            const isWinner = slot.rank === 1;

            return (
              <Box
                key={slot.rank}
                className={`top-performer__person top-performer__person--${slot.className}`}
                sx={{
                  visibility: employee ? "visible" : "hidden",
                }}
              >
                <Box className="top-performer__crown-area">
                  {isWinner && (
                    <Box className="top-performer__crown">👑</Box>
                  )}
                </Box>

                {!isWinner && (
                  <Box className="top-performer__medal">
                    {slot.medal}
                  </Box>
                )}

                <Avatar
                  src={employee?.avatarUrl || undefined}
                  alt={employee?.fullName || "Employee"}
                  className="top-performer__avatar"
                >
                  {employee ? initials(employee.fullName) : ""}
                </Avatar>

                <Box
                  className="top-performer__podium-block"
                  sx={{ height: slot.height }}
                >
                  <Typography className="top-performer__rank">
                    {slot.rank}
                  </Typography>

                  <Typography
                    className="top-performer__name"
                    title={employee?.fullName}
                  >
                    {employee?.fullName}
                  </Typography>

                  <Typography className="top-performer__percentage">
                    {employee
                      ? formatPercentage(employee.productivityPercentage)
                      : ""}
                  </Typography>

                  {isWinner && employee && (
                    <Box className="top-performer__winner-label">
                      Top Performer
                    </Box>
                  )}
                </Box>
              </Box>
            );
          })}

          <Box className="top-performer__platform">
            <Box className="top-performer__platform-light" />
          </Box>
        </Box>
      )}
    </Paper>
  );
}
