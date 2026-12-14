
import {
  Alert,
  Box,
  Stack,
  Typography,
} from "@mui/material";

import AssignmentOutlinedIcon from
  "@mui/icons-material/AssignmentOutlined";

import PendingActionsOutlinedIcon from
  "@mui/icons-material/PendingActionsOutlined";

import VerifiedOutlinedIcon from
  "@mui/icons-material/VerifiedOutlined";

import ExitToAppOutlinedIcon from
  "@mui/icons-material/ExitToAppOutlined";

import CheckCircleOutlineIcon from
  "@mui/icons-material/CheckCircleOutlined";

import WarningAmberOutlinedIcon from
  "@mui/icons-material/WarningAmberOutlined";

import OutpassSummaryCard from
  "../components/OutpassSummaryCard";

export default function OutpassDashboardPage() {

  const summaryCards = [
    {
      title: "Today's Outpasses",
      value: "—",
      icon: AssignmentOutlinedIcon,
      color: "#2563EB",
    },
    {
      title: "Pending Approvals",
      value: "—",
      icon: PendingActionsOutlinedIcon,
      color: "#D97706",
    },
    {
      title: "Approved Passes",
      value: "—",
      icon: VerifiedOutlinedIcon,
      color: "#16A34A",
    },
    {
      title: "Currently Outside",
      value: "—",
      icon: ExitToAppOutlinedIcon,
      color: "#9333EA",
    },
    {
      title: "Completed Passes",
      value: "—",
      icon: CheckCircleOutlineIcon,
      color: "#059669",
    },
    {
      title: "Overdue Returns",
      value: "—",
      icon: WarningAmberOutlinedIcon,
      color: "#DC2626",
    },
  ];

  return (
    <Stack spacing={3}>
      <Box>
        <Typography
          variant="h4"
          sx={{ fontWeight: 700 }}
        >
          Outpass Dashboard
        </Typography>

        <Typography color="text.secondary">
          Monitor employee outpasses, approvals
          and movement records.
        </Typography>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "repeat(3, 1fr)",
          },
          gap: 2,
        }}
      >
        {summaryCards.map((item) => (
          <OutpassSummaryCard
            key={item.title}
            {...item}
          />
        ))}
      </Box>

      <Alert severity="info">
        Outpass Management System is under development.
        Dashboard statistics will be available after
        backend integration.
      </Alert>
    </Stack>
  );
}
