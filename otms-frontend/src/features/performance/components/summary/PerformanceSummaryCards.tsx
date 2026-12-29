import {
  Box,
  Paper,
  Typography,
} from "@mui/material";

import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlined";
import AssignmentTurnedInOutlinedIcon from "@mui/icons-material/AssignmentTurnedInOutlined";
import PendingActionsOutlinedIcon from "@mui/icons-material/PendingActionsOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";

import type {
  PerformanceSummary,
} from "../../types/performanceSummary.types";

interface Props {
  summary: PerformanceSummary | null;
}

export default function PerformanceSummaryCards({
  summary,
}: Props) {
  const percentage = (value?: number | null) =>
    value == null ? "—" : `${value.toFixed(2)}%`;

  const cards = [
    {
      label: "Total Employees",
      value: summary?.totalEmployees,
      icon: PeopleOutlineIcon,
      color: "#2563EB",
    },
    {
      label: "Employees with Records",
      value: summary?.evaluatedEmployees,
      icon: AssignmentTurnedInOutlinedIcon,
      color: "#0891B2",
    },
    {
      label: "Without Evaluation Record",
      value: summary?.pendingEvaluations,
      icon: PendingActionsOutlinedIcon,
      color: "#D97706",
    },
    {
      label: "Average Performance",
      value: percentage(summary?.evaluatedEmployees ? summary.averagePercentage : undefined),
      icon: AssessmentOutlinedIcon,
      color: "#7C3AED",
    },
    {
      label: "Highest Performance",
      value: percentage(summary?.evaluatedEmployees ? summary.highestPercentage : undefined),
      icon: TrendingUpOutlinedIcon,
      color: "#059669",
    },
    {
      label: "Approved Records",
      value: summary?.approvedRecords,
      icon: VerifiedOutlinedIcon,
      color: "#16A34A",
    },
  ];

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, minmax(0, 1fr))",
          md: "repeat(3, minmax(0, 1fr))",
          xl: "repeat(6, minmax(0, 1fr))",
        },
        gap: 2,
      }}
    >
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Paper
            key={card.label}
            variant="outlined"
            sx={{
              p: 2,
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              minWidth: 0,
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: `${card.color}15`,
                color: card.color,
                flexShrink: 0,
              }}
            >
              <Icon />
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="body2"
                color="text.secondary"
              >
                {card.label}
              </Typography>

              <Typography
                variant="h5"
                sx={{ fontWeight: 700 }}
              >
                {card.value ?? "—"}
              </Typography>
            </Box>
          </Paper>
        );
      })}
    </Box>
  );
}
