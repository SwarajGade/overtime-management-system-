
import {
  Box,
  Card,
  CardContent,
  Stack,
  Typography,
  Divider,
} from "@mui/material";

import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";

import type {
  DashboardSummary,
} from "../types/dashboard.types";

interface RejectionSummaryProps {
  data?: DashboardSummary;
}

export default function RejectionSummary({
  data,
}: RejectionSummaryProps) {

  const stages = [
    {
      label: "Production Manager",
      value: data?.productionRejectedRequests,
    },
    {
      label: "General Manager",
      value: data?.generalManagerRejectedRequests,
    },
    {
      label: "Management",
      value: data?.managementRejectedRequests,
    },
  ];

  const totalRejected = data
    ? data.productionRejectedRequests +
      data.generalManagerRejectedRequests +
      data.managementRejectedRequests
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
          spacing={2}
          sx={{ alignItems: "center" }}
        >
          <Box
            sx={{
              width: 44,
              height: 44,
              flexShrink: 0,
              borderRadius: 2,
              backgroundColor: "#FEE2E2",
              color: "#DC2626",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CancelOutlinedIcon />
          </Box>

          <Box sx={{ flexGrow: 1 }}>
            <Typography
              variant="h6"
              sx={{ fontWeight: 700 }}
            >
              Rejected Requests
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
            >
              Rejections by approval stage
            </Typography>
          </Box>

          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              color: "#DC2626",
            }}
          >
            {totalRejected ?? "—"}
          </Typography>
        </Stack>

        <Divider sx={{ my: 2 }} />

        <Stack
          spacing={2}
          divider={<Divider />}
        >
          {stages.map((stage) => (
            <Stack
              key={stage.label}
              direction="row"
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Typography
                variant="body2"
                color="text.secondary"
              >
                {stage.label}
              </Typography>

              <Typography
                sx={{
                  fontWeight: 700,
                  color: "#DC2626",
                }}
              >
                {stage.value ?? "—"}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}
