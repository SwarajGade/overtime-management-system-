
import {
  Box,
  Card,
  CardContent,
  Stack,
  Typography,
  Divider,
} from "@mui/material";

import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import PendingActionsOutlinedIcon from "@mui/icons-material/PendingActionsOutlined";

import type {
  DashboardSummary,
} from "../types/dashboard.types";

interface WorkforceSummaryProps {
  data?: DashboardSummary;
}

export default function WorkforceSummary({
  data,
}: WorkforceSummaryProps) {

  const metrics = [
    {
      label: "Employees with approved OT",
      value: data?.approvedEmployeeCount,
      icon: GroupsOutlinedIcon,
      color: "#059669",
      backgroundColor: "#D1FAE5",
    },
    {
      label: "Pending OT hours",
      value:
        data?.pendingOvertimeMinutes === undefined
          ? undefined
          : (data.pendingOvertimeMinutes / 60).toFixed(2),
      icon: PendingActionsOutlinedIcon,
      color: "#D97706",
      backgroundColor: "#FEF3C7",
    },
  ];

  return (
    <Card
      variant="outlined"
      sx={{
        borderRadius: 3,
        borderColor: "#E2E8F0",
        height: "100%",
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Typography
          variant="h6"
          sx={{ fontWeight: 700 }}
        >
          Workforce Summary
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
        >
          Employee and overtime statistics
        </Typography>

        <Divider sx={{ my: 2 }} />

        <Stack spacing={3}>
          {metrics.map((metric) => {
            const Icon = metric.icon;

            return (
              <Stack
                key={metric.label}
                direction="row"
                spacing={2}
                sx={{ alignItems: "center" }}
              >
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    flexShrink: 0,
                    borderRadius: 2,
                    color: metric.color,
                    backgroundColor:
                      metric.backgroundColor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon />
                </Box>

                <Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {metric.label}
                  </Typography>

                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 700,
                      color: metric.color,
                    }}
                  >
                    {metric.value ?? "—"}
                  </Typography>
                </Box>
              </Stack>
            );
          })}
        </Stack>
      </CardContent>
    </Card>
  );
}
