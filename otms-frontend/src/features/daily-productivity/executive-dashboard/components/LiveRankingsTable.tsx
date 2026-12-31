import {
  Avatar,
  Box,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { DashboardEmployee } from "../types/executiveDashboard.types";

const rowBarColors = [
  "#ffd23f", // 1st - Gold
  "#38b6ff", // 2nd - Cyan
  "#4ce88b", // 3rd - Green
  "#b84dff", // 4th - Purple
  "#2f88ff", // 5th - Blue
  "#2673db", // 6th - Deep Blue
];

export default function LiveRankingsTable({
  employees,
  updatedAt,
}: {
  employees: DashboardEmployee[];
  updatedAt: string;
}) {
  return (
    <Paper
      className="executive-rankings"
      sx={{
        p: 1.3,
        height: "100%",
        minHeight: 0,
        borderRadius: 2.5,
        color: "#f5f8ff",
        border: "1.5px solid #2b82e6",
        background: "linear-gradient(145deg, #071c47, #041029)",
        boxShadow: "0 0 20px rgba(21, 156, 255, 0.25)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <Stack
        direction="row"
        spacing={1}
        sx={{
          justifyContent: "space-between",
          alignItems: "center",
          mb: 0.8,
          flexShrink: 0,
        }}
      >
        <Typography sx={{ fontWeight: 950, fontSize: 13.5 }}>
          🏆 Live Rankings
        </Typography>

        <Typography
          sx={{
            color: "#5ee58c",
            fontSize: 10,
            fontWeight: 800,
            whiteSpace: "nowrap",
          }}
        >
          ● Live Updated: {updatedAt}
        </Typography>
      </Stack>

      {/* Table */}
      <Box sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
        <Table
          stickyHeader
          size="small"
          sx={{
            "& th": {
              color: "#d4e6ff",
              background: "#0d2852",
              borderBottom: "1px solid #2e5b8c",
              fontSize: 10.5,
              fontWeight: 800,
              py: 0.6,
            },
            "& td": {
              color: "#f5f8ff",
              borderBottom: "1px solid #15345c",
              fontSize: 11,
              py: 0.45,
            },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell width={34} align="center">
                #
              </TableCell>
              <TableCell width="34%">Employee</TableCell>
              <TableCell>Productivity</TableCell>
              <TableCell width={68} align="right">
                Productivity %
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {employees.map((person, index) => {
              const barColor =
                rowBarColors[index] ?? person.color ?? "#38b6ff";

              return (
                <TableRow
                  key={person.id}
                  sx={{
                    background:
                      index === 0
                        ? "linear-gradient(90deg, rgba(184, 124, 20, 0.35), rgba(89, 64, 14, 0.15))"
                        : "transparent",
                    "&:hover": {
                      background: "rgba(22, 68, 119, 0.45)",
                    },
                  }}
                >
                  {/* Rank Badge */}
                  <TableCell align="center">
                    {index === 0 ? (
                      <Typography sx={{ fontSize: 15, lineHeight: 1 }}>
                        👑
                      </Typography>
                    ) : (
                      <Box
                        sx={{
                          width: 19,
                          height: 19,
                          mx: "auto",
                          borderRadius: "50%",
                          display: "grid",
                          placeItems: "center",
                          fontSize: 10,
                          fontWeight: 900,
                          color: "#091833",
                          bgcolor:
                            index === 1
                              ? "#c7d8eb"
                              : index === 2
                                ? "#e09658"
                                : "#9ab5d4",
                        }}
                      >
                        {index + 1}
                      </Box>
                    )}
                  </TableCell>

                  {/* Employee Name + Avatar */}
                  <TableCell>
                    <Stack
                      direction="row"
                      spacing={0.8}
                      sx={{ alignItems: "center" }}
                    >
                      <Avatar
                        src={person.photoUrl}
                        sx={{
                          width: "23px !important",
                          height: "23px !important",
                          fontSize: 9.5,
                          bgcolor: "#174778",
                          border: `1.5px solid ${barColor}`,
                          fontWeight: 900,
                        }}
                      >
                        {person.name
                          .split(" ")
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join("")}
                      </Avatar>

                      <Typography
                        sx={{
                          fontSize: 11,
                          fontWeight: index === 0 ? 900 : 700,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {person.name}
                      </Typography>
                    </Stack>
                  </TableCell>

                  {/* Wide Colored Progress Bar */}
                  <TableCell>
                    <LinearProgress
                      variant="determinate"
                      value={Math.max(
                        0,
                        Math.min(person.productivity, 100),
                      )}
                      sx={{
                        width: "100%",
                        height: "12px !important",
                        borderRadius: 6,
                        bgcolor: "#0b1f40",
                        border: "1px solid #244a75",
                        "& .MuiLinearProgress-bar": {
                          bgcolor: barColor,
                          borderRadius: 6,
                          boxShadow: `0 0 10px ${barColor}90`,
                        },
                      }}
                    />
                  </TableCell>

                  {/* Percentage */}
                  <TableCell align="right">
                    <Typography
                      sx={{
                        fontSize: 11,
                        fontWeight: 900,
                        color: index === 0 ? "#ffe066" : "#f5f8ff",
                      }}
                    >
                      {person.productivity.toFixed(1)}%
                    </Typography>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Box>
    </Paper>
  );
}