
import {
  Box,
  Card,
  CardContent,
  Stack,
  Typography,
  Divider,
} from "@mui/material";

import FactoryOutlinedIcon from "@mui/icons-material/FactoryOutlined";
import SupervisorAccountOutlinedIcon from "@mui/icons-material/SupervisorAccountOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";

import type {
  DashboardSummary,
} from "../types/dashboard.types";

interface ApprovalPipelineProps {
  data?: DashboardSummary;
}

export default function ApprovalPipeline({
  data,
}: ApprovalPipelineProps) {

  const stages = [
    {
      label: "Production Manager",
      description: "Production approval",
      value: data?.pendingProductionRequests,
      icon: FactoryOutlinedIcon,
    },
    {
      label: "General Manager",
      description: "General manager approval",
      value: data?.pendingGeneralManagerRequests,
      icon: SupervisorAccountOutlinedIcon,
    },
    {
      label: "Management",
      description: "Final approval",
      value: data?.pendingManagementRequests,
      icon: AdminPanelSettingsOutlinedIcon,
    },
  ];

  const totalPending = data
    ? data.pendingProductionRequests +
      data.pendingGeneralManagerRequests +
      data.pendingManagementRequests
    : undefined;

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
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Box>
            <Typography
              variant="h6"
              sx={{ fontWeight: 700 }}
            >
              Approval Pipeline
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
            >
              Requests awaiting approval
            </Typography>
          </Box>

          <Box
            sx={{
              px: 2,
              py: 1,
              borderRadius: 2,
              backgroundColor: "#FEF3C7",
              color: "#B45309",
            }}
          >
            <Typography
              variant="h6"
              sx={{ fontWeight: 700 }}
            >
              {totalPending ?? "—"}
            </Typography>
          </Box>
        </Stack>

        <Divider sx={{ my: 2.5 }} />

        <Stack
          spacing={2}
          divider={<Divider />}
        >
          {stages.map((stage) => {
            const Icon = stage.icon;

            return (
              <Stack
                key={stage.label}
                direction="row"
                spacing={2}
                sx={{ alignItems: "center" }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                    borderRadius: 2,
                    backgroundColor: "#FFFBEB",
                    color: "#D97706",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon />
                </Box>

                <Box sx={{ flexGrow: 1 }}>
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: 600 }}
                  >
                    {stage.label}
                  </Typography>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    {stage.description}
                  </Typography>
                </Box>

                <Typography
                  variant="h5"
                  sx={{
                    color: "#B45309",
                    fontWeight: 700,
                  }}
                >
                  {stage.value ?? "—"}
                </Typography>
              </Stack>
            );
          })}
        </Stack>
      </CardContent>
    </Card>
  );
}
